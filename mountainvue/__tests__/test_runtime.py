from pathlib import Path
from typing import Literal
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from mountainvue.app import AppController
from mountainvue.controller import ControllerBase
from mountainvue.development.isolation import IsolatedAppContext
from mountainvue.frontend import (
    BuildMetadata,
    resolve_frontend,
    vite_stylesheets,
    write_build_metadata,
)
from mountainvue.paths import ManagedViewPath
from mountainvue.render import RenderNull
from mountainvue.runtime import RuntimePayload, ServerConfig, set_runtime_payload


class RuntimeController(ControllerBase):
    url = "/"
    view_path = "home/page.vue"

    def render(self) -> None:
        return None


@pytest.mark.parametrize("development", [True, False])
def test_runtime_only_exposes_traceback_in_development(
    tmp_path: Path, development: bool
):
    app = AppController(view_root=tmp_path)
    IsolatedAppContext(
        "app", "controller", use_dev_exceptions=development
    ).mount_exceptions(app)

    @app.app.get("/fails")
    def fails():
        raise RuntimeError("development traceback test")

    with TestClient(app.app, raise_server_exceptions=False) as client:
        response = client.get("/fails")

    assert response.status_code == 500
    assert ("RuntimeError: development traceback test" in response.text) == development


def runtime_payload(
    mode: Literal["development", "production"],
    *,
    dev_server_origin: str | None = None,
) -> RuntimePayload:
    return RuntimePayload(
        schema_version=1,
        mode=mode,
        generation=1,
        webcontroller="package.app:controller",
        server=ServerConfig(host="127.0.0.1", port=5006),
        dev_server_origin=dev_server_origin,
    )


def test_production_frontend_is_resolved_from_route_definition(tmp_path: Path):
    view_root = tmp_path / "views"
    page = view_root / "home" / "page.vue"
    page.parent.mkdir(parents=True)
    page.write_text("<template><main>Home</main></template>")
    (view_root / ".mountainvue" / "ssr").mkdir(parents=True)
    (view_root / ".mountainvue" / "static").mkdir()
    (view_root / ".mountainvue" / "ssr" / "runtime_controller.js").write_text(
        "server bundle"
    )
    (view_root / ".mountainvue" / "static" / "runtime_controller.js").write_text(
        "client bundle"
    )

    set_runtime_payload(runtime_payload("production"))
    try:
        app = AppController(view_root=view_root)
        app.register(RuntimeController())
        definition = app.graph.get_definitions_for_cls(RuntimeController)[0]
        frontend = resolve_frontend(
            definition,
            build_metadata=BuildMetadata(
                static_artifact_shas={"runtime_controller.js": "coordinated"}
            ),
        )
    finally:
        set_runtime_payload(None)

    assert frontend.server_script == "server bundle"
    assert frontend.client_imports == ("/static/runtime_controller.js?v=coordinated",)
    assert not hasattr(definition.controller, "_ssr_path")
    assert not hasattr(definition.controller, "_bundled_scripts")


def test_vite_client_is_generated_without_route_files(tmp_path: Path):
    view_root = tmp_path / "views"
    page = view_root / "home" / "page.vue"
    page.parent.mkdir(parents=True)
    page.write_text("<template><main>Home</main></template>")
    styles = view_root / "main.css"
    styles.write_text("body { color: hotpink; }")

    payload = runtime_payload("development", dev_server_origin="http://127.0.0.1:5173")
    set_runtime_payload(payload)
    try:
        app = AppController(view_root=view_root)
        app.register(RuntimeController())
        definition = app.graph.get_definitions_for_cls(RuntimeController)[0]
        with patch(
            "mountainvue.frontend.mountainvue_rs.compile_frontend_ssr",
            return_value=("server bundle", "source map"),
        ):
            frontend = resolve_frontend(
                definition,
                build_metadata=None,
            )
        with patch("mountainvue.app.render_ssr", return_value="<main>Home</main>"):
            response = app.compile_html(
                frontend.server_script,
                RenderNull(),
                {"RuntimeController": RenderNull()},
                inline_client_script=None,
                external_client_imports=list(frontend.client_imports),
            )
        stylesheets = vite_stylesheets(view_root)
    finally:
        set_runtime_payload(None)

    assert frontend.client_imports[0].startswith(
        "http://127.0.0.1:5173/@mountainvue/client?"
    )
    assert ".mountainvue-vite" not in frontend.client_imports[0]
    assert stylesheets == [
        (
            f"http://127.0.0.1:5173/@fs/{styles.resolve().as_posix()}?direct",
            styles.resolve().as_posix(),
        )
    ]
    html = bytes(response.body).decode()
    assert html.index('rel="stylesheet"') < html.index("</head>") < html.index("<body>")
    assert f"@fs/{styles.resolve().as_posix()}?direct" in html
    assert not (view_root / ".mountainvue-vite").exists()


def test_build_metadata_hashes_final_static_assets(tmp_path: Path):
    view_root = ManagedViewPath.from_view_root(tmp_path / "views")
    view_root.mkdir()
    static_dir = view_root.get_managed_static_dir()
    (static_dir / "app_main.css").write_text("body {}")
    (static_dir / "home.js").write_text("export default null")

    write_build_metadata(view_root)

    metadata = BuildMetadata.model_validate_json(
        (view_root.get_managed_metadata_dir() / "metadata.json").read_text()
    )
    assert set(metadata.static_artifact_shas) == {"app_main.css", "home.js"}
