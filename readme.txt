=== Qistass Pay for WooCommerce ===
Contributors: Qistass LLC
Tags: payments, gateway, woocommerce, syria
Requires at least: 6.0
Tested up to: 6.6
Requires PHP: 7.4
WC requires at least: 8.0
WC tested up to: 11.0
Stable tag: 1.4.2
License: MIT

Official Qistass Pay payment gateway for WooCommerce — accept payments via
Qistass Pay directly in your WooCommerce checkout.

== Description ==

Adds "Qistass Pay" as a payment method on your WooCommerce checkout. When a
customer chooses it, a secure popup window opens with Qistass Pay's own
hosted checkout page — your store's page never navigates away (same UX as
PayPal). Order creation, verification, and webhook handling all run through
Qistass Pay's real, live API — see https://pay.qistass.com/developers/ for
the underlying API this plugin wraps.

= Features =
* Popup checkout — customer never leaves your store's page.
* Automatic fallback to a full-page redirect if the popup is blocked.
* Signed webhook handling (HMAC-SHA256) for reliable payment confirmation,
  independent of whether the customer's browser makes it back to your site.
* Server-side payment verification before any order is ever marked paid —
  never trusts the browser return alone.

== Installation ==

1. Upload this plugin's folder to `/wp-content/plugins/`, or install the
   zip directly via WordPress admin → Plugins → Add New → Upload Plugin.
2. Activate the plugin.
3. Go to WooCommerce → Settings → Payments → Qistass Pay → Manage.
4. Enter your Public Key, Secret Key, Merchant Number, and Webhook Secret
   (get these from your Qistass Pay merchant dashboard after registering at
   https://pay.qistass.com/merchant/registration).
5. Set your Webhook URL in your Qistass Pay dashboard to:
   `https://yourstore.com/wc-api/qistass_pay_webhook/`
6. Enable the gateway and you're done — no code changes needed.

== Changelog ==

= 1.4.2 =
* The webhook secret now defaults to your secret key, which is what Qistass
  Pay signs webhooks with. Leave the field empty; before this, an empty field
  meant every webhook was rejected and orders only completed on the return
  page.
* Full refunds from the WooCommerce order screen. Wallet payments go back to
  the customer's wallet right away; card, USDT and Sham Cash payments are
  refunded through Qistass Pay support.

= 1.4.1 =
* Fixed: after finishing (or cancelling) payment inside the popup, the
  shopper's own tab now correctly lands on the real WooCommerce
  order-received page — previously it just reloaded the checkout page,
  leaving a completed payment with no visible confirmation on your site.

= 1.4.0 =
* Checkout now opens in a popup window by default instead of a full-page
  redirect — customer never leaves your store. Falls back automatically to
  the previous full-page-redirect behavior if the popup is blocked.

= 1.3.3 =
* Initial public WooCommerce gateway: create-order, callback verification,
  signed webhook handling.
