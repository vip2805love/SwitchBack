// On a client-side navigation Next keeps a parallel slot's last content
// when the new URL has no match in it - so after creating a booking,
// router.push("/bookings?created=...") left the drawer open on top of the
// list. Matching every other URL here and rendering nothing closes the
// drawer as part of that same navigation, with no full-page reload.
// The intercepted routes in (.)bookings are more specific, so they still win.
export default function ModalCatchAll() {
  return null;
}
