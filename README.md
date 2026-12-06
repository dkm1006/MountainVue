# MountainVue

![MountainVue logo](media/mountainvue.svg)

![Python Version](https://img.shields.io/python/required-version-toml?tomlFilePath=https%3A%2F%2Fraw.githubusercontent.com%2Fdkm1006%2FMountainVue%2Frefs%2Fheads%2Fmain%2Fpyproject.toml)
[![Test status](https://github.com/dkm1006/MountainVue/actions/workflows/test.yml/badge.svg)](https://github.com/dkm1006/MountainVue/actions)


<p align="center"><i>Move fast. Climb mountains. Don't break things.</i></p>

MountainVue 🏔️ is a framework for building web apps with Python and Vue 3. Python controllers provide typed data and actions to Vue single-file components. Vite builds the frontend for server-side rendering and browser hydration.

MountainVue is a Vue 3 fork of [Mountaineer](https://github.com/piercefreeman/mountaineer), originally created by Pierce Freeman. It builds on Mountaineer's Python controller and typed client architecture. The original MIT copyright notice is preserved in [LICENSE](LICENSE).

## Main Features

Each framework has its own unique features and tradeoffs. MountainVue focuses on developer productivity above all else, with production speed a close second.

- 📝 Typehints up and down the stack: frontend, backend, and database
- 🎙️ Trivially easy client<->server communication, data binding, and function calling
- 🌎 Optimized server rendering for better accessibility and SEO
- 🏹 Static analysis of web pages for strong validation: link validity, data access, etc.
- 🤩 Skip the API or Node.js server just to serve frontend clients

## Getting Started

### New Project

To get started as quickly as possible, we bundle a project generator that sets up a simple project after a quick Q&A. Make sure you have pipx [installed](https://pipx.pypa.io/stable/installation/).

```bash
$ pipx run create-mountainvue-app
```

MountainVue projects all follow a similar structure. After running this CLI you should see a new folder called `my_webapp`, with folders like the following:

```
my_webapp
  /controllers
    /home.py
  /models
    /mymodel.py
  /views
    /app
      /home
        /page.vue
      /layout.vue
    /package.json
    /tsconfig.json
  /app.py
  /cli.py
pyproject.toml
```

Every service file is nested under the `my_webapp` root package. The `views` folder is your Vue and TypeScript project, with its own `package.json` and `tsconfig.json`. Routes live in nested folders as `page.vue` files, and `layout.vue` files wrap their pages through Vue's default `<slot />`. Each route still has a Python controller in `controllers`.

In `<script setup lang="ts">`, call the generated `useServer()` composable and read fields on the returned reactive object (for example, `serverState.todos`). Don't destructure render fields: reading them through the object lets Vue track updates from server actions.

### Migrating from Mountaineer

Switch your project dependency and Python imports from `mountaineer` to `mountainvue`. Use the `mountainvue-dev`, `mountainvue-watch`, and `mountainvue-prod` commands, and rename `MOUNTAINEER_*` environment variables to `MOUNTAINVUE_*`. Regenerate the typed client instead of editing generated files by hand.

Replace React components with Vue 3 single-file components, set controller `view_path` values to the new `.vue` files, and replace layout `children` with `<slot />`. Replace `react` and `react-dom` with `vue` in `views/package.json`, reinstall frontend dependencies, and rebuild. Apart from import changes, Python controllers, actions, and render models do not need to be rewritten.

### Development

If you're starting a new application from scratch, you'll typically want to create your new database tables. Make sure you have postgres running. We bundle a docker compose file for convenience with `create-mountainvue-app`.

```bash
docker compose up -d
uv run createdb
```

Of course you can also use an existing database instance, simply configure it in the `.env` file in the project root.

MountainVue relies on watching your project for changes and doing progressive compilation. We provide a few CLI commands to help with this.

While doing development work, you'll usually want to preview the frontend and automatically build dependent files. You can do this with:

```bash
$ uv run mountainvue-dev

Found 4 Python libraries for warm reload: click, fastapi, mountainvue, pydantic
Started Python backend in 2.05s
Local http://127.0.0.1:5006
```

Navigate to http://127.0.0.1:5006 to see your new webapp running.

Or, if you just want to watch the source tree for changes without hosting the server. Watching will allow your frontend to pick up API definitions from your backend controllers:

```bash
$ uv run mountainvue-watch
```

Both native commands are installed with MountainVue and discover the project
automatically.

### Documentation

- [MountainVue Tutorial](docs/guides/quickstart/page.mdx)
- [Project Generator](docs/guides/create-app/page.mdx)
- [Philosophy & Tradeoffs](docs/guides/philosophy/page.mdx)
- [Concepts](docs/guides/views/page.mdx)
- [API](docs/api/actions/page.mdx)
