import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { generated, manual, type DocsPath, type GeneratedSkillMeta } from '../meta.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

interface ReviewedGeneration {
  sha: string
  version: string | undefined
}

type SourceReport = { project: string } & (
  | { status: 'pending' | 'unchanged', currentSha: string }
  | { status: 'changed', currentSha: string, title: string, body: string }
  | { status: 'error', message: string }
)

function runGit(args: string[], cwd = root): string {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
}

function sourcePath(project: string): string {
  return join(root, 'sources', project)
}

function sourceInitialized(project: string): boolean {
  return existsSync(join(sourcePath(project), '.git'))
}

function submoduleConfigured(project: string): boolean {
  const gitmodulesPath = join(root, '.gitmodules')
  if (!existsSync(gitmodulesPath))
    return false
  return readFileSync(gitmodulesPath, 'utf8')
    .split(/\r?\n/)
    .some(line => line.trim() === `path = sources/${project}`)
}

function generationPath(project: string): string {
  return join(root, 'skills', project, 'GENERATION.md')
}

function requireGeneratedProject(
  project: string | undefined,
): [string, GeneratedSkillMeta] {
  if (!project || !generated[project]) {
    const available = Object.keys(generated).join(', ')
    throw new Error(
      `Unknown generated project: ${project ?? '(missing)'}. Available: ${available}`,
    )
  }
  return [project, generated[project]]
}

function readReviewedGeneration(project: string): ReviewedGeneration | null {
  const path = generationPath(project)
  if (!existsSync(path))
    return null
  const generation = readFileSync(path, 'utf8')
  const date = generation.match(/^- \*\*Generated:\*\* (\d{4}-\d{2}-\d{2})$/m)?.[1]
  if (!date || new Date(date).toJSON()?.slice(0, 10) !== date)
    return null
  const sha = generation.match(/^- \*\*Git SHA:\*\* `([^`\r\n]+)`$/m)?.[1].trim()
  if (!sha)
    return null
  const version = generation.match(/^- \*\*Project Version:\*\* `([^`\r\n]+)`$/m)?.[1]
  return { sha, version }
}

function listSkills(): void {
  for (const project of Object.keys(generated)) {
    const source = sourceInitialized(project) ? 'initialized' : 'missing'
    const generation = readReviewedGeneration(project) ? 'reviewed' : 'pending'
    console.log(
      `generated ${project} source=${source} generation=${generation}`,
    )
  }

  for (const skill of manual)
    console.log(`manual ${skill}`)
}

function initializeSource(project: string, meta: GeneratedSkillMeta): void {
  if (sourceInitialized(project))
    throw new Error(`Generated source is already initialized: sources/${project}`)

  if (submoduleConfigured(project)) {
    runGit(['submodule', 'update', '--init', '--recursive', '--checkout', `sources/${project}`])
  }
  else {
    if (existsSync(sourcePath(project)))
      throw new Error(`Source directory already exists: sources/${project}`)
    runGit(['submodule', 'add', meta.source, `sources/${project}`])
  }
}

function normalizeDocsPaths(docsPath: DocsPath): readonly string[] {
  return typeof docsPath === 'string' ? [docsPath] : docsPath
}

function initProject(projectArgument: string | undefined): void {
  const [project, meta] = requireGeneratedProject(projectArgument)
  initializeSource(project, meta)
  const paths = normalizeDocsPaths(meta.docsPath).map(path => `sources/${project}/${path}`)
  console.log(`Initialized generated source: ${project}`)
  console.log(`Documentation: ${paths.join(', ')}`)
}

function documentationDiff(
  source: string,
  docsPath: DocsPath,
  reviewedSha: string,
  currentSha: string,
  options: string[],
): string {
  const baseline = runGit(['rev-parse', '--verify', '--end-of-options', `${reviewedSha}^{commit}`], source)
  return runGit([
    '--literal-pathspecs', 'diff', '--no-color', '--find-renames', ...options,
    `${baseline}..${currentSha}`, '--', ...normalizeDocsPaths(docsPath),
  ], source)
}

function checkProject(projectArgument: string | undefined): void {
  const [project, meta] = requireGeneratedProject(projectArgument)
  const source = sourcePath(project)
  if (!sourceInitialized(project))
    throw new Error(
      `Generated source is not initialized: sources/${project}. Run: pnpm start init ${project}`,
    )

  const currentSha = runGit(['rev-parse', 'HEAD'], source)
  const reviewedSha = readReviewedGeneration(project)?.sha
  if (!reviewedSha) {
    console.log(`Initial generation pending for ${project}.`)
    console.log(`Current SHA: ${currentSha}`)
    return
  }

  if (reviewedSha === currentSha) {
    console.log(`${project} matches the reviewed source at ${currentSha}.`)
    return
  }

  const diffStat = documentationDiff(source, meta.docsPath, reviewedSha, currentSha, ['--stat'])
  console.log(`Reviewed SHA: ${reviewedSha}`)
  console.log(`Current SHA: ${currentSha}`)
  console.log('Documentation diff stat:')
  console.log(diffStat || '(no documentation changes)')
}

function updateSource(project: string, mode: '--merge' | '--checkout'): void {
  runGit([
    'submodule',
    'update',
    '--init',
    '--remote',
    mode,
    `sources/${project}`,
  ])
}

function updateProject(projectArgument: string | undefined): void {
  const [project] = requireGeneratedProject(projectArgument)
  updateSource(project, '--merge')
  checkProject(project)
}

function markdownCodeBlock(value: string): string {
  return value.split('\n').map(line => `    ${line}`).join('\n')
}

function reportProject(project: string, meta: GeneratedSkillMeta): SourceReport {
  if (!sourceInitialized(project))
    initializeSource(project, meta)
  updateSource(project, '--checkout')

  const source = sourcePath(project)
  const currentSha = runGit(['rev-parse', 'HEAD'], source)
  const reviewed = readReviewedGeneration(project)
  if (!reviewed)
    return { project, status: 'pending', currentSha }

  const diffStat = documentationDiff(source, meta.docsPath, reviewed.sha, currentSha, ['--stat'])
  if (!diffStat)
    return { project, status: 'unchanged', currentSha }

  const changedFiles = documentationDiff(source, meta.docsPath, reviewed.sha, currentSha, [
    '--name-status', '--diff-filter=ADR',
  ])
  const currentVersion = runGit(['describe', '--tags', '--always', currentSha], source)
  const reviewedVersion = reviewed.version ?? runGit([
    'describe', '--tags', '--always', '--end-of-options', reviewed.sha,
  ], source)
  const body = [
    `Project: \`${project}\``,
    '',
    markdownCodeBlock([
      `Reviewed SHA: ${reviewed.sha}`,
      `Reviewed version: ${reviewedVersion}`,
      `Current SHA: ${currentSha}`,
      `Current version: ${currentVersion}`,
    ].join('\n')),
    '',
    '### Documentation diff stat',
    '',
    markdownCodeBlock(diffStat),
    '',
    '### Added, removed, and renamed documentation files',
    '',
    changedFiles ? markdownCodeBlock(changedFiles) : 'None.',
    '',
    '### Agent prompt',
    '',
    markdownCodeBlock(`Update skill for ${project}`),
  ].join('\n')
  return { project, status: 'changed', currentSha, title: `Source update available: ${project}`, body }
}

function reportSources(projectArgument: string | undefined): void {
  const projects = projectArgument ? [requireGeneratedProject(projectArgument)] : Object.entries(generated)
  const reports = projects.map(([project, meta]): SourceReport => {
    try {
      return reportProject(project, meta)
    }
    catch (error) {
      process.exitCode = 1
      return { project, status: 'error', message: error instanceof Error ? error.message : String(error) }
    }
  })
  console.log(JSON.stringify(reports, null, 2))
}

function printUsage(): void {
  console.error(`Usage:
  pnpm start list
  pnpm start init <project>
  pnpm start check <project>
  pnpm start update <project>
  pnpm --silent start report [project]`)
}

function main(): void {
  const [command, project, ...extraArguments] = process.argv.slice(2)

  if (
    !command
    || extraArguments.length > 0
    || (command === 'list' && project)
    || !['list', 'init', 'check', 'update', 'report'].includes(command)
  ) {
    printUsage()
    process.exitCode = 1
    return
  }

  if (command === 'list')
    listSkills()
  else if (command === 'init')
    initProject(project)
  else if (command === 'check')
    checkProject(project)
  else if (command === 'report')
    reportSources(project)
  else
    updateProject(project)
}

try {
  main()
}
catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
