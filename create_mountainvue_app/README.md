# Create MountainVue App

CLI to scaffold a [MountainVue](https://github.com/dkm1006/MountainVue) project. MountainVue is a Vue 3 fork of Pierce Freeman's [Mountaineer](https://github.com/piercefreeman/mountaineer) framework.

```bash
uv run create-mountainvue-app
```

## Installing UV

UV is a fast Python package installer and resolver, written in Rust. Follow their [install guide](https://github.com/astral-sh/uv#installation) to get started.

## Development

If you're making frequent changes in development, you can create a fresh project directory:

```bash
rm -rf test-project && uv run create-mountainvue-app --output-path test-project --mountainvue-dev-path ../
```

For local development on the CLI itself, install in editable mode:

```bash
uv pip install -e .
```
