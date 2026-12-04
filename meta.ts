export interface GeneratedSkillMeta {
  source: string
  docsPath: string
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
}

export const manual: string[] = [
  'axiomatic-design',
  'correct',
  'crew',
  'macos',
  'reflect',
  'reframe',
  'sharpen',
]
