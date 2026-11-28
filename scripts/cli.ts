import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { generated, manual, type GeneratedSkillMeta } from '../meta.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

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

function readReviewedSha(project: string): string | null {
  const path = generationPath(project)
  if (!existsSync(path))
    return null
  const generation = readFileSync(path, 'utf8')
  const date = generation.match(/^- \*\*Generated:\*\* (\d{4}-\d{2}-\d{2})$/m)?.[1]
  if (!date || new Date(date).toJSON()?.slice(0, 10) !== date)
    return null
  return generation.match(/^- \*\*Git SHA:\*\* `([^`]+)`$/m)?.[1].trim() || null
}

function listSkills(): void {
  for (const project of Object.keys(generated)) {
    const source = sourceInitialized(project) ? 'initialized' : 'missing'
    const generation = readReviewedSha(project) ? 'reviewed' : 'pending'
    console.log(
      `generated ${project} source=${source} generation=${generation}`,
    )
  }

  for (const skill of manual)
    console.log(`manual ${skill}`)
}

function initProject(projectArgument: string | undefined): void {
  const [project, meta] = requireGeneratedProject(projectArgument)
  if (sourceInitialized(project))
    throw new Error(`Generated source is already initialized: sources/${project}`)

  if (submoduleConfigured(project)) {
    runGit(['submodule', 'update', '--init', '--recursive', `sources/${project}`])
  }
  else {
    if (existsSync(sourcePath(project)))
      throw new Error(`Source directory already exists: sources/${project}`)
    runGit(['submodule', 'add', meta.source, `sources/${project}`])
  }
  console.log(`Initialized generated source: ${project}`)
  console.log(`Documentation: sources/${project}/${meta.docsPath}`)
}

function checkProject(projectArgument: string | undefined): void {
  const [project, meta] = requireGeneratedProject(projectArgument)
  const source = sourcePath(project)
  if (!sourceInitialized(project))
    throw new Error(
      `Generated source is not initialized: sources/${project}. Run: pnpm start init ${project}`,
    )

  const currentSha = runGit(['rev-parse', 'HEAD'], source)
  const reviewedSha = readReviewedSha(project)
  if (!reviewedSha) {
    console.log(`Initial generation pending for ${project}.`)
    console.log(`Current SHA: ${currentSha}`)
    return
  }

  if (reviewedSha === currentSha) {
    console.log(`${project} matches the reviewed source at ${currentSha}.`)
    return
  }

  const diffStat = runGit(
    ['diff', '--stat', `${reviewedSha}..HEAD`, '--', `${meta.docsPath}/`],
    source,
  )
  console.log(`Reviewed SHA: ${reviewedSha}`)
  console.log(`Current SHA: ${currentSha}`)
  console.log('Documentation diff stat:')
  console.log(diffStat || '(no documentation changes)')
}

function updateProject(projectArgument: string | undefined): void {
  const [project] = requireGeneratedProject(projectArgument)

  runGit([
    'submodule',
    'update',
    '--init',
    '--remote',
    '--merge',
    `sources/${project}`,
  ])
  checkProject(project)
}

function printUsage(): void {
  console.error(`Usage:
  pnpm start list
  pnpm start init <project>
  pnpm start check <project>
  pnpm start update <project>`)
}

function main(): void {
  const [command, project, ...extraArguments] = process.argv.slice(2)

  if (
    !command
    || extraArguments.length > 0
    || (command === 'list' && project)
    || !['list', 'init', 'check', 'update'].includes(command)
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
