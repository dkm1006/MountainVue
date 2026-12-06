import importlib
from traceback import format_exception

from fastapi import Request
from fastapi.responses import PlainTextResponse

from mountainvue.app import AppController
from mountainvue.client_builder.builder import APIBuilder
from mountainvue.logging import setup_internal_logger

LOGGER = setup_internal_logger(__name__)


class IsolatedAppContext:
    """Load one application controller inside a Python runtime process."""

    def __init__(
        self,
        module_name: str,
        controller_name: str,
        use_dev_exceptions: bool = True,
    ):
        self.module_name = module_name
        self.controller_name = controller_name
        self.use_dev_exceptions = use_dev_exceptions
        self.app_controller: AppController | None = None
        self.js_compiler: APIBuilder | None = None

    @classmethod
    def from_webcontroller(cls, webcontroller: str, use_dev_exceptions: bool = True):
        module_name, separator, controller_name = webcontroller.partition(":")
        if not separator or not module_name or not controller_name:
            raise ValueError("webcontroller must look like package.module:controller")
        return cls(
            module_name=module_name,
            controller_name=controller_name,
            use_dev_exceptions=use_dev_exceptions,
        )

    async def initialize_app_state(self) -> None:
        controller = getattr(
            importlib.import_module(self.module_name),
            self.controller_name,
        )
        if not isinstance(controller, AppController):
            raise TypeError(
                f"{self.module_name}:{self.controller_name} is not an AppController"
            )

        self.app_controller = controller
        self.mount_exceptions(controller)
        self.js_compiler = APIBuilder(controller)

    def mount_exceptions(self, app_controller: AppController) -> None:
        """Register a development traceback without depending on upstream React views."""
        if self.use_dev_exceptions:
            app_controller.app.exception_handler(Exception)(self.handle_dev_exception)

    async def handle_dev_exception(self, request: Request, exc: Exception):
        """Return a plain-text development traceback for GET requests."""
        LOGGER.error("Handling dev exception: %s", exc)
        if request.method != "GET":
            raise exc

        return PlainTextResponse("".join(format_exception(exc)), status_code=500)
