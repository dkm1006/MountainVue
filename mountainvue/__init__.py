# Re-export some core dependencies from other packages that will
# be used across projects
from fastapi import Depends as Depends

from mountainvue.actions.passthrough_dec import passthrough as passthrough
from mountainvue.actions.sideeffect_dec import sideeffect as sideeffect
from mountainvue.app import AppController as AppController
from mountainvue.config import ConfigBase as ConfigBase
from mountainvue.controller import ControllerBase as ControllerBase
from mountainvue.controller_layout import LayoutControllerBase as LayoutControllerBase
from mountainvue.dependencies import CoreDependencies as CoreDependencies
from mountainvue.exceptions import APIException as APIException
from mountainvue.paths import ManagedViewPath as ManagedViewPath
from mountainvue.render import (
    LinkAttribute as LinkAttribute,
    MetaAttribute as MetaAttribute,
    Metadata as Metadata,
    RenderBase as RenderBase,
    ScriptAttribute as ScriptAttribute,
    ThemeColorMeta as ThemeColorMeta,
    ViewportMeta as ViewportMeta,
)
