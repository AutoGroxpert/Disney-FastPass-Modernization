"""VB6 legacy VIP app: tests that need their own freshly launched instance."""
from vip_app import CATEGORIES, GRID_COLUMNS

GUEST = {"first": "Mickey", "last": "FastPass", "gender": "Male", "category": "Movie"}


def test_vb6_legacy_launch_initial_state(fresh_vip):
    vip = fresh_vip
    assert vip.win.window_text() == "VIP Database"
    assert vip.connection_state() == "Online"
    assert vip.vip_count() == 0
    assert vip.rows() == []
    assert vip.column_headers() == GRID_COLUMNS
    assert vip.category_items() == CATEGORIES
    for auto_id in ("tbFirstName", "tbLastName", "rbMale", "rbFemale",
                    "btAdd", "btLoad", "btSave", "btClear"):
        assert vip.by_id(auto_id).is_enabled(), auto_id


def test_vb6_legacy_delete_disabled_until_row_selected(fresh_vip):
    vip = fresh_vip
    assert vip.selected_rows() == []
    assert not vip.delete_enabled()

    vip.fill_vip(**GUEST)
    assert not vip.delete_enabled(), "typing input must not enable Delete"

    vip.add_vip(**GUEST)
    assert vip.selected_rows() == [{"First Name": "Mickey", "Last Name": "FastPass",
                                    "Gender": "Male", "Category": "Movie"}]
    assert vip.delete_enabled(), "Delete enables once a grid row is selected"


def test_vb6_legacy_exit_via_file_menu(fresh_vip):
    fresh_vip.exit_via_menu()
    assert not fresh_vip.is_running
