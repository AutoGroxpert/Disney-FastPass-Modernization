"""Page object for the VB6 legacy "VIP Database" desktop app (VipV3.exe).

Uses the pywinauto UIA backend, which exposes the guest grid cells, status bar
labels and File menu items that the win32 backend cannot see.
"""
import os

from pywinauto import Application, Desktop
from pywinauto.timings import wait_until

DEFAULT_EXE_PATH = r"C:\Users\jbranham\Desktop\VipV3.exe"
CATEGORIES = ["Other", "Music", "Movie", "Science", "Sport", "Politics"]
GRID_COLUMNS = ["First Name", "Last Name", "Gender", "Category"]

STATE_SYSTEM_SELECTED = 0x2
TIMEOUT = 10
POLL = 0.05


def exe_path():
    return os.environ.get("VIP_EXE_PATH", DEFAULT_EXE_PATH)


class VipApp:
    def __init__(self, path=None):
        self.exe_path = path or exe_path()
        self.app = None
        self.win = None
        self._controls = {}

    # --- lifecycle -------------------------------------------------------

    def start(self, timeout=20):
        if not os.path.isfile(self.exe_path):
            raise FileNotFoundError(f"VB6 legacy app not found: {self.exe_path} (set VIP_EXE_PATH)")
        self.app = Application(backend="uia").start(self.exe_path)
        spec = self.app.window(auto_id="formVipApplication")
        spec.wait("ready", timeout=timeout)
        self.win = spec.wrapper_object()
        # The form's controls live for the whole process, so one tree walk is
        # enough; walking the UIA tree on every lookup dominated the run time.
        self._controls = {
            el.element_info.automation_id: el
            for el in self.win.descendants()
            if el.element_info.automation_id
        }
        return self

    def exit_via_menu(self, timeout=TIMEOUT):
        self.dismiss_dialogs()
        self.menu("IdExit")
        self.app.wait_for_process_exit(timeout=timeout)

    def kill(self):
        if self.is_running:
            self.app.kill()

    @property
    def is_running(self):
        return self.app is not None and self.app.is_process_running()

    # --- element lookup --------------------------------------------------

    def by_id(self, auto_id):
        try:
            return self._controls[auto_id]
        except KeyError:
            raise LookupError(f"No element with automation id {auto_id!r}") from None

    @staticmethod
    def by_title(parent, title, control_type):
        for el in parent.descendants(control_type=control_type):
            if el.window_text() == title:
                return el
        raise LookupError(f"No {control_type} titled {title!r}")

    # --- status bar ------------------------------------------------------

    def status_texts(self):
        return [c.window_text() for c in self.by_id("statusStrip1").children()]

    def vip_count(self):
        label = next(t for t in self.status_texts() if t.startswith("VIP count:"))
        return int(label.split(":", 1)[1])

    def connection_state(self):
        return self.status_texts()[1]

    def wait_count(self, expected):
        wait_until(TIMEOUT, POLL, lambda: self.vip_count() == expected)

    # --- data input ------------------------------------------------------

    def fill_vip(self, first, last, gender="Male", category="Other"):
        self.by_id("tbFirstName").set_edit_text(first)
        self.by_id("tbLastName").set_edit_text(last)
        self.by_id("rbFemale" if gender == "Female" else "rbMale").select()
        self.select_category(category)

    def select_category(self, name):
        self.by_title(self.by_id("lbCategory"), name, "ListItem").select()

    def category_items(self):
        return [i.window_text() for i in self.by_id("lbCategory").children(control_type="ListItem")]

    def add_vip(self, first, last, gender="Male", category="Other"):
        before = self.vip_count()
        self.fill_vip(first, last, gender, category)
        self.by_id("btAdd").invoke()
        self.wait_count(before + 1)

    def click_add(self):
        """Real mouse click. Use when Add is expected to open a modal dialog:
        UIA Invoke does not return until a modal it opens is closed."""
        self._click(self.by_id("btAdd"))

    def delete_enabled(self):
        return self.by_id("btDelete").is_enabled()

    # --- grid ------------------------------------------------------------

    def grid(self):
        return self.by_id("dataGridView1")

    def column_headers(self):
        return [h.window_text() for h in self.grid().descendants(control_type="Header")]

    def _grid_rows(self):
        """Data rows as UIA elements, without the trailing empty new-row placeholder."""
        rows = []
        for row in self.grid().children(control_type="Custom"):
            if not row.window_text().startswith("Row "):
                continue
            cells = row.children(control_type="DataItem")
            values = [c.iface_value.CurrentValue for c in cells]
            if all(v in (None, "", "(null)") for v in values):
                continue
            rows.append((row, cells, dict(zip(GRID_COLUMNS, values))))
        return rows

    def rows(self):
        return [values for _, _, values in self._grid_rows()]

    def selected_rows(self):
        return [values for row, _, values in self._grid_rows()
                if row.legacy_properties().get("State", 0) & STATE_SYSTEM_SELECTED]

    def find_vip(self, first=None, last=None):
        return [r for r in self.rows()
                if (first is None or r["First Name"] == first)
                and (last is None or r["Last Name"] == last)]

    def select_vip(self, first, last):
        row, cells, _ = next((r for r in self._grid_rows()
                              if r[2]["First Name"] == first and r[2]["Last Name"] == last))
        self._click(cells[0])
        wait_until(TIMEOUT, POLL, lambda: any(
            s["First Name"] == first and s["Last Name"] == last for s in self.selected_rows()))

    def delete_vip(self, first, last):
        before = self.vip_count()
        self.select_vip(first, last)
        self.by_id("btDelete").invoke()
        self.wait_count(before - 1)

    def clear(self):
        self.by_id("btClear").invoke()
        self.wait_count(0)

    # --- menu ------------------------------------------------------------

    def _top_level_window_count(self):
        return len(Desktop(backend="uia").windows(process=self.app.process))

    def menu(self, item):
        # The File drop-down's items report stale visibility, so wait for the
        # drop-down's own top-level window to appear and close instead.
        file_menu = self.by_title(self.by_id("menuStrip1"), "File", "MenuItem")
        self._click(file_menu)
        wait_until(TIMEOUT, POLL, lambda: self._top_level_window_count() > 1)
        self.by_title(file_menu, item, "MenuItem").click_input()
        if item != "IdExit":
            wait_until(TIMEOUT, POLL, lambda: self._top_level_window_count() == 1)

    def disconnect(self):
        self.menu("IdDisconnect")
        wait_until(TIMEOUT, POLL, lambda: self.connection_state() == "Offline")

    def connect(self, answer="Yes", timeout=15):
        self.menu("IdConnect")
        dialog = self.wait_dialog()
        self.press_dialog_button(dialog, answer)
        if answer == "Yes":
            wait_until(timeout, POLL, lambda: self.connection_state() == "Online")

    # --- modal dialogs ---------------------------------------------------

    def dialogs(self):
        return self.win.children(control_type="Window")

    def wait_dialog(self, timeout=TIMEOUT):
        wait_until(timeout, POLL, lambda: len(self.dialogs()) > 0)
        return self.dialogs()[0]

    @staticmethod
    def dialog_text(dialog):
        return [t.window_text() for t in dialog.descendants(control_type="Text")]

    def press_dialog_button(self, dialog, name):
        self.by_title(dialog, name, "Button").invoke()
        wait_until(TIMEOUT, POLL, lambda: len(self.dialogs()) == 0)

    def dismiss_dialogs(self):
        for dialog in self.dialogs():
            for name in ("OK", "No", "Close"):
                try:
                    self.press_dialog_button(dialog, name)
                    break
                except LookupError:
                    continue

    # --- helpers ---------------------------------------------------------

    def _click(self, element):
        self.win.set_focus()
        element.click_input()

    def screenshot(self, path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        self.win.set_focus()
        wait_until(TIMEOUT, POLL, self.win.is_active)
        self.win.capture_as_image().save(path)
        return path
