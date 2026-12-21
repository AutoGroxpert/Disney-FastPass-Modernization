import os
import sys

import pytest

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ROOT)

from vip_app import VipApp  # noqa: E402

DEFAULT_JUNIT_PATH = os.path.join(ROOT, "reports", "junit-legacy.xml")
SCREENSHOT_DIR = os.environ.get("VIP_SCREENSHOT_DIR", os.path.join(ROOT, "reports", "screenshots"))


@pytest.hookimpl(tryfirst=True)
def pytest_configure(config):
    # Default JUnit output lives under the suite folder regardless of the
    # working directory; --junitxml=<path> or VIP_JUNIT_PATH override it.
    if not config.option.xmlpath:
        config.option.xmlpath = os.environ.get("VIP_JUNIT_PATH") or DEFAULT_JUNIT_PATH


@pytest.fixture(scope="module")
def vip():
    """One shared app instance per module; `clean_state` resets it between tests."""
    app = VipApp().start()
    yield app
    if app.is_running:
        try:
            app.exit_via_menu()
        finally:
            app.kill()


@pytest.fixture
def fresh_vip():
    """A dedicated app instance for tests that depend on just-launched state."""
    app = VipApp().start()
    yield app
    app.kill()


@pytest.fixture(autouse=True)
def clean_state(request):
    """Tests sharing `vip` start from an empty, online grid, so they are
    idempotent and order-independent. The app keeps guests in memory only."""
    if "vip" not in request.fixturenames:
        yield
        return
    app = request.getfixturevalue("vip")
    app.dismiss_dialogs()
    if app.connection_state() != "Online":
        app.connect()
    app.clear()
    yield
    if app.is_running:
        app.dismiss_dialogs()
        app.clear()


@pytest.fixture
def screenshot_dir():
    os.makedirs(SCREENSHOT_DIR, exist_ok=True)
    return SCREENSHOT_DIR
