"""VB6 legacy VIP app: guest record flows on one shared, reset-per-test instance."""
import os

GUEST = {"first": "Mickey", "last": "FastPass", "gender": "Male", "category": "Movie"}
GUEST_2 = {"first": "Minnie", "last": "Lightning", "gender": "Female", "category": "Music"}

MICKEY = {"First Name": "Mickey", "Last Name": "FastPass", "Gender": "Male", "Category": "Movie"}
MINNIE = {"First Name": "Minnie", "Last Name": "Lightning", "Gender": "Female", "Category": "Music"}


def test_vb6_legacy_add_vip_increments_count(vip, screenshot_dir):
    assert vip.vip_count() == 0

    vip.fill_vip(**GUEST)
    vip.screenshot(os.path.join(screenshot_dir, "01-data-entry.png"))
    vip.by_id("btAdd").invoke()
    vip.wait_count(1)
    assert vip.rows() == [MICKEY]

    vip.add_vip(**GUEST_2)
    assert vip.vip_count() == 2
    assert vip.rows() == [MICKEY, MINNIE]
    vip.screenshot(os.path.join(screenshot_dir, "02-guests-in-list.png"))

    vip.clear()
    assert vip.vip_count() == 0
    assert vip.rows() == []


def test_vb6_legacy_look_up_vip_by_name(vip):
    vip.add_vip(**GUEST)
    vip.add_vip(**GUEST_2)

    assert vip.find_vip(last="Lightning") == [MINNIE]
    assert vip.find_vip(first="Nobody") == []


def test_vb6_legacy_delete_selected_vip(vip):
    vip.add_vip(**GUEST)
    vip.add_vip(**GUEST_2)

    vip.delete_vip("Mickey", "FastPass")

    assert vip.vip_count() == 1
    assert vip.rows() == [MINNIE]


def test_vb6_legacy_add_requires_first_name(vip):
    vip.fill_vip("", "NoFirstName")
    vip.click_add()

    dialog = vip.wait_dialog()
    assert "Please specify 'First Name' value" in vip.dialog_text(dialog)
    vip.press_dialog_button(dialog, "OK")

    assert vip.vip_count() == 0
    assert vip.rows() == []


def test_vb6_legacy_add_requires_last_name(vip):
    vip.fill_vip("NoLastName", "")
    vip.click_add()

    dialog = vip.wait_dialog()
    # The legacy app reuses its First Name message for this case (see README).
    assert any(t.startswith("Please specify") for t in vip.dialog_text(dialog))
    vip.press_dialog_button(dialog, "OK")

    assert vip.vip_count() == 0
    assert vip.rows() == []


def test_vb6_legacy_disconnect_and_reconnect(vip):
    vip.disconnect()
    assert vip.connection_state() == "Offline"

    vip.connect(answer="Yes")
    assert vip.connection_state() == "Online"
