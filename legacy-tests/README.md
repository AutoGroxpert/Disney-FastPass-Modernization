# VB6 legacy VIP app: UI tests (pywinauto + pytest)

Black-box UI tests for the **VB6 legacy VIP Database app** (`VipV3.exe`), the legacy target in the
VIP Fast Pass modernization demo. We don't own the app's source, so the tests drive the real UI
through pywinauto's **UIA** backend. UIA exposes the guest grid cells, the status bar and the File
menu; the win32 backend can't see them.

## Setup

```powershell
py -3 -m pip install --user -r requirements.txt
```

## Run

```powershell
cd legacy-tests            # or C:\Users\jbranham\Desktop\vip-pywinauto-tests
py -3 -m pytest
```

A full run takes about 20 seconds (9 tests).

| Setting | Default | Override |
|---|---|---|
| App exe | `C:\Users\jbranham\Desktop\VipV3.exe` | `VIP_EXE_PATH` env var |
| JUnit XML | `reports/junit-legacy.xml` under this folder, whatever the working directory | `--junitxml=<path>` on the CLI, or `VIP_JUNIT_PATH` env var |
| Screenshots | `reports/screenshots/` under this folder | `VIP_SCREENSHOT_DIR` env var |

Examples:

```powershell
$env:VIP_EXE_PATH = "D:\apps\VipV3.exe"; py -3 -m pytest
py -3 -m pytest --junitxml="$env:BUILD_ARTIFACTSTAGINGDIRECTORY\junit-legacy.xml"
```

## Tests

| Test | Instance | What it checks |
|---|---|---|
| `test_vb6_legacy_launch_initial_state` | fresh | Title, Online status, `VIP count: 0`, empty grid, column headers, category list, input controls enabled |
| `test_vb6_legacy_delete_disabled_until_row_selected` | fresh | Delete is disabled with no rows and while typing; it enables once a grid row is selected |
| `test_vb6_legacy_exit_via_file_menu` | fresh | File > Exit ends the process |
| `test_vb6_legacy_add_vip_increments_count` | shared | **Core path:** add a VIP, the count increments, the row shows in the grid, then Clear cleans up (takes screenshots) |
| `test_vb6_legacy_look_up_vip_by_name` | shared | Find a guest in the grid by name |
| `test_vb6_legacy_delete_selected_vip` | shared | Select a row, Delete; that row is removed and the count drops |
| `test_vb6_legacy_add_requires_first_name` | shared | Missing First Name opens a validation dialog and adds nothing |
| `test_vb6_legacy_add_requires_last_name` | shared | Missing Last Name opens a validation dialog and adds nothing |
| `test_vb6_legacy_disconnect_and_reconnect` | shared | File > Disconnect shows Offline; File > Connect, Yes shows Online |

**Shared instance:** one app per test module. An autouse fixture dismisses stray dialogs, makes sure
the app is Online and presses **Clear** (`btClear`) before and after every test, so tests are
idempotent and order-independent. The launch, Delete-enablement and exit tests each start their
own instance, because they depend on just-launched state.

## Demo safety

The app keeps guests in memory only, and the tests never use Save or Load. Each test cleans up the
records it creates, and the suite only stops app instances it started itself (File > Exit, with a
kill fallback).

## Legacy caveats

These are current behaviors of the VB6 legacy app. The suite documents them but doesn't assert them as requirements:

- **Adding a guest while Offline succeeds.** File > Disconnect doesn't block Add, so records can be
  added with no database connection. The modern replacement should not copy this.
- **The missing-Last-Name dialog has the wrong text.** It says "Please specify 'First Name' value".
  The test only asserts that a validation dialog appears and nothing is added.
- **Delete stays enabled after Clear**, even though the grid is empty. Adding a guest auto-selects
  the new row, so Delete enables as soon as a row exists.
- **Save and Load aren't real persistence.** Save only shows "Saving data ..." with
  "N VIP(s) stored successfully", and Load doesn't change the grid. Neither is tested.
- **No search, no edit.** Lookup scans the grid; selecting a row doesn't load it into the input
  fields for editing.

## Azure DevOps (self-hosted `Default` pool)

UI automation needs an interactive, unlocked desktop. Run the agent interactively (not as a
Windows service) with auto-logon, and keep the screen from locking.

The **Legacy** stage in the repo's `azure-pipelines.yml` runs this suite on the agent named by
`legacyAgentName` (`LOCAL`). It runs in parallel with the web tests and doesn't gate deploy. It
publishes the JUnit results as "Legacy VB6 VIP Database (pywinauto)" and `reports/screenshots/` as
the `legacy-screenshots-<attempt>` artifact. Change the exe path with the pipeline's `VIP_EXE_PATH`
variable.

## Notes for maintainers

- Static controls are looked up once per launch and cached. Walking the UIA tree on every lookup
  made the original suite about 4x slower.
- All waits are UIA state polls (status bar text, dialog present, row selected, menu drop-down
  window open or closed). There are no fixed sleeps.
- Buttons that open a modal (Add with missing data, File > Connect) use a real mouse click
  (`click_input`). UIA `Invoke` doesn't return until a modal it opens is closed.
- The File drop-down's items report stale visibility, so `menu()` waits for the drop-down's own
  top-level window instead.
- pywinauto warns that a 32-bit app should be driven by 32-bit Python. The UIA backend works across
  bitness, so `pytest.ini` filters that warning out.
