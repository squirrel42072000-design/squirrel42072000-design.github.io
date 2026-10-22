/* config.js — app-wide settings set once by the app owner.
 *
 * googleClientId: the app's Google OAuth "Web application" Client ID
 * (project "rootling-companion", client "Rootling Web"). Its Authorized
 * JavaScript origins include this site's address. With it set, every
 * user gets a plain "Continue with Google" button and the "Connect
 * Gmail + Calendar" helper — two clicks, no setup of their own (Google
 * still asks each person to allow access). A Client ID is public by
 * design — it is not a secret, and no secret ever goes in this file.
 * If it were ever '', the Google buttons would simply not appear and
 * on-device accounts would carry on alone. There is no user-facing
 * setup screen and there never will be: nobody using Rootling should
 * ever be sent to a developer console. */
window.ROOTLING_CONFIG = {
  googleClientId: '733665351116-sl44ddanfg7f2t0eps67i0ij7m0gbe0a.apps.googleusercontent.com'
};
