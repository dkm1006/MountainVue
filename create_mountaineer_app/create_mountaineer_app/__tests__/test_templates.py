import json
import sys
from pathlib import Path

import pytest

if sys.version_info >= (3, 11):
    from tomllib import loads as toml_loads
else:
    from toml import loads as toml_loads

from create_mountaineer_app.builder import build_project
from create_mountaineer_app.enums import PackageManager
from create_mountaineer_app.generation import ProjectMetadata


def test_project_template_exposes_migrate_script():
    template_path = (
        Path(__file__).parent / ".." / "templates" / "project" / "pyproject.toml.jinja"
    ).resolve()

    template_contents = template_path.read_text()

    assert 'migrate = "{{ project_name }}.cli:migrate"' in template_contents


def test_project_template_readme_mentions_renewing_node_modules_volume():
    template_path = (
        Path(__file__).parent / ".." / "templates" / "project" / "README.md"
    ).resolve()

    template_contents = template_path.read_text()

    assert "docker compose up -d --build --renew-anon-volumes" in template_contents
    assert "docker compose down -v" in template_contents
    assert "anonymous Docker volume" in template_contents


def test_project_template_build_copies_agent_docs(tmp_path: Path):
    metadata = ProjectMetadata(
        project_name="my_project",
        author_name="John Appleseed",
        author_email="test@email.com",
        project_path=tmp_path,
        package_manager=PackageManager.UV,
        use_tailwind=False,
        editor_config=None,
        create_stub_files=False,
        mountaineer_min_version="0.2.5",
        mountaineer_dev_path=None,
    )

    build_project(metadata, install_deps=False)

    assert (tmp_path / "AGENTS.md").exists()
    assert (tmp_path / "CLAUDE.md").read_text() == (
        "Read and follow [AGENTS.md](./AGENTS.md)."
    )


def test_project_template_build_copies_dockerignore(tmp_path: Path):
    metadata = ProjectMetadata(
        project_name="my_project",
        author_name="John Appleseed",
        author_email="test@email.com",
        project_path=tmp_path,
        package_manager=PackageManager.UV,
        use_tailwind=True,
        editor_config=None,
        create_stub_files=False,
        mountaineer_min_version="0.2.5",
        mountaineer_dev_path=None,
    )

    build_project(metadata, install_deps=False)

    dockerignore = (tmp_path / ".dockerignore").read_text().splitlines()
    assert ".venv" in dockerignore
    assert "**/.venv" in dockerignore
    assert "node_modules" in dockerignore
    assert "**/node_modules" in dockerignore


def test_project_package_force_includes_hidden_dockerignore():
    pyproject_path = (Path(__file__).parent / ".." / ".." / "pyproject.toml").resolve()
    pyproject = toml_loads(pyproject_path.read_text())

    force_included_files = pyproject["tool"]["hatch"]["build"]["force-include"]

    assert (
        force_included_files["create_mountaineer_app/templates/project/.dockerignore"]
        == "create_mountaineer_app/templates/project/.dockerignore"
    )


def test_project_template_build_uses_node_20_for_docker_builds(tmp_path: Path):
    metadata = ProjectMetadata(
        project_name="my_project",
        author_name="John Appleseed",
        author_email="test@email.com",
        project_path=tmp_path,
        package_manager=PackageManager.UV,
        use_tailwind=True,
        editor_config=None,
        create_stub_files=False,
        mountaineer_min_version="0.2.5",
        mountaineer_dev_path=None,
    )

    build_project(metadata, install_deps=False)

    dockerfile = (tmp_path / "Dockerfile").read_text()
    dockerfile_local = (tmp_path / "Dockerfile.local").read_text()

    for contents in (dockerfile, dockerfile_local):
        assert "FROM node:20-bookworm-slim" in contents
        assert "node-runtime" in contents
        assert (
            "COPY --from=node-runtime /usr/local/bin/node /usr/local/bin/node"
            in contents
        )
        assert (
            "COPY --from=node-runtime /usr/local/lib/node_modules /usr/local/lib/node_modules"
            in contents
        )
        assert (
            "ln -sf ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm"
            in contents
        )

    assert "apt-get install -y --no-install-recommends nodejs" not in dockerfile
    assert (
        "apt-get install -y --no-install-recommends nodejs npm" not in dockerfile_local
    )


def test_project_template_build_uses_postgres_18_volume_layout(tmp_path: Path):
    metadata = ProjectMetadata(
        project_name="my_project",
        author_name="John Appleseed",
        author_email="test@email.com",
        project_path=tmp_path,
        package_manager=PackageManager.UV,
        use_tailwind=False,
        editor_config=None,
        create_stub_files=False,
        mountaineer_min_version="0.2.5",
        mountaineer_dev_path=None,
    )

    build_project(metadata, install_deps=False)

    docker_compose = (tmp_path / "docker-compose.yml").read_text()

    assert "image: postgres:18" in docker_compose
    assert "my_project_postgres_data:/var/lib/postgresql" in docker_compose
    assert "/var/lib/postgresql/data" not in docker_compose


def test_project_template_build_adds_database_setup_guard(tmp_path: Path):
    metadata = ProjectMetadata(
        project_name="my_project",
        author_name="John Appleseed",
        author_email="test@email.com",
        project_path=tmp_path,
        package_manager=PackageManager.UV,
        use_tailwind=True,
        editor_config=None,
        create_stub_files=True,
        mountaineer_min_version="0.2.5",
        mountaineer_dev_path=None,
    )

    build_project(metadata, install_deps=False)

    home_controller = (tmp_path / "my_project" / "controllers" / "home.py").read_text()
    views_path = tmp_path / "my_project" / "views" / "app"
    home_view = (views_path / "home" / "page.vue").read_text()
    detail_view = (views_path / "detail" / "page.vue").read_text()
    database_setup_helper = (tmp_path / "my_project" / "database_setup.py").read_text()
    database_setup_view = (
        views_path / "_common" / "database-setup-page.vue"
    ).read_text()
    bootstrap_sql = (tmp_path / "bootstrap.sql").read_text().lower()

    assert "database_setup_required" in home_controller
    assert "get_database_setup_required" in home_controller
    assert "DatabaseSetupPage" in home_view
    assert "database_setup_required.createdb_command" in home_view
    assert "DatabaseSetupPage" in detail_view
    assert "database_setup_required.createdb_command" in detail_view
    assert 'CREATEDB_COMMAND = "uv run createdb"' in database_setup_helper
    assert "{{ createdbCommand }}" in database_setup_view
    assert "refresh this page" in database_setup_view.lower()
    assert "create table" not in bootstrap_sql
    assert "insert into" not in bootstrap_sql


@pytest.mark.parametrize("use_tailwind", [False, True])
def test_project_template_build_uses_vue(tmp_path: Path, use_tailwind: bool):
    metadata = ProjectMetadata(
        project_name="my_project",
        author_name="John Appleseed",
        author_email="test@email.com",
        project_path=tmp_path,
        package_manager=PackageManager.UV,
        use_tailwind=use_tailwind,
        editor_config=None,
        create_stub_files=True,
        mountaineer_min_version="0.2.5",
        mountaineer_dev_path=None,
    )

    build_project(metadata, install_deps=False)

    project = tmp_path / "my_project"
    views = project / "views"
    package = json.loads((views / "package.json").read_text())
    tsconfig = json.loads((views / "tsconfig.json").read_text())

    assert package["dependencies"]["vue"].startswith("3.5.")
    assert not {"react", "react-dom", "@types/react"} & (
        package["dependencies"].keys() | package.get("devDependencies", {}).keys()
    )
    assert ("tailwindcss" in package.get("devDependencies", {})) == use_tailwind
    assert "./**/*.vue" in tsconfig["include"]
    assert not list(views.rglob("*.tsx"))

    assert (views / "app" / "home" / "page.vue").is_file()
    assert (views / "app" / "detail" / "page.vue").is_file()
