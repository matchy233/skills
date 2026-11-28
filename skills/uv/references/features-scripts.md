---
name: features-scripts
description: Runs standalone Python scripts with uv: PEP 723 inline metadata, uv add --script, uv run --with, --no-project, shebangs, script lockfiles, and reproducibility with exclude-newer.
---

# Scripts

Use scripts for standalone files. uv builds a cached, per-script environment on
demand; do not keep a long-lived environment by hand.

## Choosing how to supply dependencies

| Situation | Command |
| --- | --- |
| No third-party imports | `uv run example.py` |
| One-off dependency | `uv run --with rich example.py` (repeat `--with`; version specs allowed) |
| Script should carry its dependencies | inline metadata (below) |
| Script lives in a project and needs the project | `uv run example.py` |
| Script lives in a project but does not need it | `uv run --no-project example.py` (flag goes before the script name) |

Inside a project, `--with` adds packages alongside project dependencies for that
run and leaves `pyproject.toml` unchanged. Use `--no-project` to skip the project.

## Inline metadata (PEP 723)

```sh
uv init --script example.py --python 3.12
uv add --script example.py 'requests<3' rich
uv add --index "https://example.com/simple" --script example.py 'requests<3'
```

```python
# /// script
# requires-python = ">=3.12"
# dependencies = [
#   "requests<3",
#   "rich",
# ]
# [tool.uv]
# exclude-newer = "2023-10-16T00:00:00Z"
# ///
```

- `dependencies` must be present, even if empty.
- With inline metadata, `uv run` ignores the surrounding project's
  dependencies automatically; `--no-project` is not needed.
- `requires-python` is honored and the interpreter may be downloaded (see
  [features-python-versions](features-python-versions.md)).
- `[tool.uv]` in the block supports uv settings: `exclude-newer` for
  reproducibility, `[[tool.uv.index]]` for indexes, `preview-features`.
- Script environments are stored in the cache, so `uv cache clean` removes them.

## Locking a script

```sh
uv lock --script example.py      # writes example.py.lock next to it
uv run --script example.py       # reuses the lock, updates it if needed
uv export --script example.py
uv tree --script example.py
```

Scripts are never locked automatically. Without a lock file, the same commands
work but create none.

## Other forms

- Stdin: `echo 'print(1)' | uv run -`.
- Executable script:

  ```python
  #!/usr/bin/env -S uv run --script
  ```

  Then `chmod +x`. Metadata block goes below the shebang.
- `.pyw` files run with `pythonw` on Windows.
- Specific interpreter: `uv run --python 3.10 example.py`.
- Remote scripts such as a Hugging Face URL get `HF_TOKEN` forwarded to
  `huggingface.co` automatically; `UV_NO_HF_TOKEN=1` disables it.
- `uv run --env-file .env` loads dotenv files (see
  [core-configuration](core-configuration.md)).

<!--
Official source references:
- Local: `sources/uv/docs/guides/scripts.md`
  Web: https://docs.astral.sh/uv/guides/scripts/
- Local: `sources/uv/docs/concepts/projects/run.md`
  Web: https://docs.astral.sh/uv/concepts/projects/run/
- Local: `sources/uv/docs/concepts/authentication/third-party.md`
  Web: https://docs.astral.sh/uv/concepts/authentication/third-party/
- Local: `sources/uv/docs/concepts/preview.md`
  Web: https://docs.astral.sh/uv/concepts/preview/
-->
