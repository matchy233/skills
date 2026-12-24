export type DocsPath = string | readonly [string, ...string[]]

export interface GeneratedSkillMeta {
  source: string
  docsPath: DocsPath
}

export const generated: Record<string, GeneratedSkillMeta> = {
  chezmoi: {
    source: 'https://github.com/twpayne/chezmoi',
    docsPath: 'assets/chezmoi.io/docs',
  },
  uv: {
    source: 'https://github.com/astral-sh/uv',
    docsPath: 'docs',
  },
  pixi: {
    source: 'https://github.com/prefix-dev/pixi',
    docsPath: 'docs',
  },
  zerobrew: {
    source: 'https://github.com/zerobrewhq/zerobrew',
    docsPath: ['README.md', 'zb_cli/src'],
  },
}

export const manual: string[] = [
  'autopilot',
  'axiomatic-design',
  'correct',
  'inline-genui',
  'macos',
  'paseo-routing',
  'pr-workflow',
  'reflect',
  'reframe',
  'repo-security',
  'satori-creative-graphic-design',
  'sharpen',
  'simplify-diff',
  'slides',
  'speak-human',
  'ub-mode',
  'web-fetch',
  'windows',
  'wsl',
]
