// Free Fire টপ-আপ অ্যাপ সার্ভার — কোনো npm প্যাকেজ লাগে না, শুধু Node.js 18+
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = (() => {
// দোকানের তথ্য। পেমেন্ট নম্বর হোস্টিংয়ের Environment Variable থেকে আসবে।
return {
  shopName: process.env.SHOP_NAME || 'Sojib Top Up',
  paymentNumbers: {
    'বিকাশ': process.env.BKASH_NUMBER || '',
    'নগদ': process.env.NAGAD_NUMBER || '',
    'রকেট': process.env.ROCKET_NUMBER || ''
  },
  packages: [
    { id: 'weekly', name: 'Weekly Membership', price: 162 },
    { id: 'monthly', name: 'Monthly Membership', price: 790 },
    { id: 'd25', name: '25 ডায়মন্ড', price: 27 },
    { id: 'd50', name: '50 ডায়মন্ড', price: 43 },
    { id: 'd115', name: '115 ডায়মন্ড', price: 84 },
    { id: 'd240', name: '240 ডায়মন্ড', price: 163 },
    { id: 'd355', name: '355 ডায়মন্ড', price: 242 },
    { id: 'd505', name: '505 ডায়মন্ড', price: 343 },
    { id: 'd610', name: '610 ডায়মন্ড', price: 404 },
    { id: 'd850', name: '850 ডায়মন্ড', price: 555 },
    { id: 'd1090', name: '1090 ডায়মন্ড', price: 720 },
    { id: 'd1240', name: '1240 ডায়মন্ড', price: 800 },
    { id: 'd2530', name: '2530 ডায়মন্ড', price: 1610 },
    { id: 'd5060', name: '5060 ডায়মন্ড', price: 3210 },
    { id: 'd7590', name: '7590 ডায়মন্ড', price: 4820 },
    { id: 'd10120', name: '10120 ডায়মন্ড', price: 6410 }
  ]
};

})();
/**
 * ডায়মন্ড ডেলিভারি ইঞ্জিন (নিরাপদ সংস্করণ)
 * মোড ১: SIMULATION — টেস্টিংয়ের জন্য, আসল ডায়মন্ড যায় না
 * মোড ২: API — শুধু নিজের বৈধ রিসেলার API থাকলে
 * Puppeteer বট মোড রাখা হয়নি: তা আসল ডেলিভারি নিশ্চিত করে না
 * এবং অ্যাকাউন্ট ব্যান / পেমেন্ট আটকে যাওয়ার ঝুঁকি থাকে।
 */
async function deliverDiamonds(order) {
  const mode = (process.env.DELIVERY_MODE || 'SIMULATION').toUpperCase();
  console.log(`[DELIVERY] Order ${order.orderId} | UID: ${order.uid} | Package: ${order.packageName} | Mode: ${mode}`);

  if (mode === 'API') {
    if (!process.env.RESELLER_API_URL || !process.env.RESELLER_API_KEY) {
      throw new Error('RESELLER_API_URL / RESELLER_API_KEY সেট করা নেই');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(process.env.RESELLER_API_URL, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.RESELLER_API_KEY}`
        },
        body: JSON.stringify({
          player_uid: order.uid,
          product_code: order.packageId,
          reference_id: order.orderId // idempotency: একই অর্ডার দুবার পাঠালেও একবারই ডেলিভারি হওয়া উচিত
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success === false) {
        throw new Error(data.message || 'Reseller API delivery failed');
      }
      return { mode, providerRef: data.transaction_id || `API-${Date.now()}` };
    } finally {
      clearTimeout(timer);
    }
  }

  if (mode !== 'SIMULATION') {
    throw new Error(`অসমর্থিত DELIVERY_MODE: ${mode} (SIMULATION বা API ব্যবহার করুন)`);
  }

  // SIMULATION: শুধু টেস্ট — আসল ডায়মন্ড পাঠানো হয় না
  await new Promise(resolve => setTimeout(resolve, 1500));
  return { mode, providerRef: `SIM-OK-${Date.now()}` };
}




const PORT = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'change-me-admin';
const DATA_FILE = path.join(__dirname, 'data', 'orders.json');
const INDEX_HTML = Buffer.from('PCFkb2N0eXBlIGh0bWw+CjxodG1sIGxhbmc9ImJuIj4KPGhlYWQ+CjxtZXRhIGNoYXJzZXQ9InV0Zi04Ij4KPG1ldGEgbmFtZT0idmlld3BvcnQiIGNvbnRlbnQ9IndpZHRoPWRldmljZS13aWR0aCxpbml0aWFsLXNjYWxlPTEiPgo8dGl0bGU+U29qaWIgVG9wIFVwIOKAlCBGcmVlIEZpcmUg4Kah4Ka+4Kav4Ka84Kau4Kao4KeN4KahIOCmn+Cmqi3gpobgpqo8L3RpdGxlPgo8c3R5bGU+CiAgOnJvb3R7LS1iZzojMGIxMDIwOy0tY2FyZDojMTUxYzMzOy0tY2FyZDI6IzFiMjQ0MjstLXRleHQ6I2Y0ZjZmZjstLW11dGVkOiNhOWIyZDA7LS1hY2NlbnQ6I2ZmYjAyMDstLWFjY2VudDI6I2ZmNWEzYzstLW9rOiMyZWU2YTg7LS1saW5lOiMyYTM1NjB9CiAgKntib3gtc2l6aW5nOmJvcmRlci1ib3h9IGJvZHl7bWFyZ2luOjA7Zm9udC1mYW1pbHk6c3lzdGVtLXVpLC1hcHBsZS1zeXN0ZW0sIlNlZ29lIFVJIixSb2JvdG8sIk5vdG8gU2FucyBCZW5nYWxpIixzYW5zLXNlcmlmO2JhY2tncm91bmQ6cmFkaWFsLWdyYWRpZW50KDkwMHB4IDUwMHB4IGF0IDgwJSAtMTAlLCMzYTJhNmIgMCx0cmFuc3BhcmVudCA2MCUpLHJhZGlhbC1ncmFkaWVudCg3MDBweCA0MDBweCBhdCAtMTAlIDEwJSwjNmIyYTFhIDAsdHJhbnNwYXJlbnQgNTUlKSx2YXIoLS1iZyk7Y29sb3I6dmFyKC0tdGV4dCl9CiAgLndyYXB7bWF4LXdpZHRoOjg4MHB4O21hcmdpbjowIGF1dG87cGFkZGluZzoyMHB4IDE2cHggMTEwcHh9CiAgaGVhZGVye2Rpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjthbGlnbi1pdGVtczpjZW50ZXI7Z2FwOjEycHg7cGFkZGluZzoxMHB4IDAgMThweH0KICAubG9nb3tmb250LXNpemU6MjRweDtmb250LXdlaWdodDo4MDA7bGV0dGVyLXNwYWNpbmc6LjJweH0ubG9nbyBzcGFue2NvbG9yOnZhcigtLWFjY2VudCl9CiAgLmJhZGdle2ZvbnQtc2l6ZToxMnB4O2NvbG9yOiMwYjEwMjA7YmFja2dyb3VuZDp2YXIoLS1hY2NlbnQpO2ZvbnQtd2VpZ2h0OjcwMDtwYWRkaW5nOjVweCAxMHB4O2JvcmRlci1yYWRpdXM6OTk5cHh9CiAgLmhlcm97YmFja2dyb3VuZDpsaW5lYXItZ3JhZGllbnQoMTM1ZGVnLCMyMzJjNTIsIzE3MWUzOCk7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1saW5lKTtib3JkZXItcmFkaXVzOjIwcHg7cGFkZGluZzoyMnB4fQogIGgxe21hcmdpbjowIDAgOHB4O2ZvbnQtc2l6ZTozMHB4O2xpbmUtaGVpZ2h0OjEuMjV9IC5oZXJvIHB7bWFyZ2luOjA7Y29sb3I6dmFyKC0tbXV0ZWQpO2xpbmUtaGVpZ2h0OjEuNn0KICAuY2FyZHtiYWNrZ3JvdW5kOnZhcigtLWNhcmQpO2JvcmRlcjoxcHggc29saWQgdmFyKC0tbGluZSk7Ym9yZGVyLXJhZGl1czoxOHB4O3BhZGRpbmc6MThweDttYXJnaW4tdG9wOjE2cHh9CiAgaDJ7bWFyZ2luOjAgMCAxNHB4O2ZvbnQtc2l6ZToxOHB4fSBoMiBpe2ZvbnQtc3R5bGU6bm9ybWFsO2NvbG9yOnZhcigtLWFjY2VudCk7bWFyZ2luLXJpZ2h0OjZweH0KICBsYWJlbHtkaXNwbGF5OmJsb2NrO2ZvbnQtc2l6ZToxNHB4O2NvbG9yOnZhcigtLW11dGVkKTttYXJnaW4tYm90dG9tOjdweH0KICBpbnB1dFt0eXBlPXRleHRdLGlucHV0W3R5cGU9dGVsXSxpbnB1dFt0eXBlPW51bWJlcl17d2lkdGg6MTAwJTtwYWRkaW5nOjE0cHg7Ym9yZGVyLXJhZGl1czoxMnB4O2JvcmRlcjoxcHggc29saWQgdmFyKC0tbGluZSk7YmFja2dyb3VuZDp2YXIoLS1jYXJkMik7Y29sb3I6dmFyKC0tdGV4dCk7Zm9udC1zaXplOjE2cHg7b3V0bGluZTpub25lfQogIGlucHV0OmZvY3Vze2JvcmRlci1jb2xvcjp2YXIoLS1hY2NlbnQpfQogIC5oaW50e2ZvbnQtc2l6ZToxM3B4O2NvbG9yOnZhcigtLW11dGVkKTttYXJnaW4tdG9wOjdweH0uZXJye2NvbG9yOiNmZjhhN2E7Zm9udC1zaXplOjEzcHg7bWFyZ2luLXRvcDo3cHg7ZGlzcGxheTpub25lfQogIC5ncmlke2Rpc3BsYXk6Z3JpZDtncmlkLXRlbXBsYXRlLWNvbHVtbnM6cmVwZWF0KGF1dG8tZmlsbCxtaW5tYXgoMTUwcHgsMWZyKSk7Z2FwOjEycHh9CiAgLnBhY2t7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1saW5lKTtiYWNrZ3JvdW5kOnZhcigtLWNhcmQyKTtib3JkZXItcmFkaXVzOjE2cHg7cGFkZGluZzoxNnB4O3RleHQtYWxpZ246bGVmdDtjb2xvcjp2YXIoLS10ZXh0KTtjdXJzb3I6cG9pbnRlcjtmb250OmluaGVyaXR9CiAgLnBhY2s6aG92ZXJ7Ym9yZGVyLWNvbG9yOiM0NjU0OGN9LnBhY2suc2Vse2JvcmRlci1jb2xvcjp2YXIoLS1hY2NlbnQpO2JveC1zaGFkb3c6MCAwIDAgMnB4IHJnYmEoMjU1LDE3NiwzMiwuMzUpfQogIC5wYWNrIC5ke2ZvbnQtc2l6ZToyMHB4O2ZvbnQtd2VpZ2h0OjgwMH0ucGFjayAucHtjb2xvcjp2YXIoLS1hY2NlbnQpO2ZvbnQtd2VpZ2h0OjcwMDttYXJnaW4tdG9wOjZweH0ucGFjayAudGFne2ZvbnQtc2l6ZToxMXB4O2NvbG9yOnZhcigtLW9rKTtmb250LXdlaWdodDo3MDB9CiAgLnBheXtkaXNwbGF5OmdyaWQ7Z3JpZC10ZW1wbGF0ZS1jb2x1bW5zOnJlcGVhdCgzLDFmcik7Z2FwOjEycHh9CiAgLnBheSBidXR0b257cGFkZGluZzoxNnB4IDhweDtib3JkZXItcmFkaXVzOjE0cHg7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1saW5lKTtiYWNrZ3JvdW5kOnZhcigtLWNhcmQyKTtjb2xvcjp2YXIoLS10ZXh0KTtmb250OmluaGVyaXQ7Zm9udC13ZWlnaHQ6NzAwO2N1cnNvcjpwb2ludGVyfQogIC5wYXkgYnV0dG9uLnNlbHtib3JkZXItY29sb3I6dmFyKC0tYWNjZW50KTtib3gtc2hhZG93OjAgMCAwIDJweCByZ2JhKDI1NSwxNzYsMzIsLjM1KX0KICAuc3RlcHN7ZGlzcGxheTpncmlkO2dyaWQtdGVtcGxhdGUtY29sdW1uczpyZXBlYXQoYXV0by1maXQsbWlubWF4KDIwMHB4LDFmcikpO2dhcDoxMnB4O2NvbG9yOnZhcigtLW11dGVkKTtsaW5lLWhlaWdodDoxLjY7Zm9udC1zaXplOjE0cHh9CiAgLnN0ZXBzIGJ7Y29sb3I6dmFyKC0tdGV4dCk7ZGlzcGxheTpibG9jazttYXJnaW4tYm90dG9tOjRweH0KICAuYmFye3Bvc2l0aW9uOmZpeGVkO2xlZnQ6MDtyaWdodDowO2JvdHRvbTowO2JhY2tncm91bmQ6cmdiYSgxMSwxNiwzMiwuOTIpO2JhY2tkcm9wLWZpbHRlcjpibHVyKDhweCk7Ym9yZGVyLXRvcDoxcHggc29saWQgdmFyKC0tbGluZSl9CiAgLmJhci1pbnttYXgtd2lkdGg6ODgwcHg7bWFyZ2luOjAgYXV0bztwYWRkaW5nOjEycHggMTZweDtkaXNwbGF5OmZsZXg7Z2FwOjE0cHg7YWxpZ24taXRlbXM6Y2VudGVyO2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVufQogIC50b3RhbHtmb250LXNpemU6MTRweDtjb2xvcjp2YXIoLS1tdXRlZCk7bGluZS1oZWlnaHQ6MS40NX0udG90YWwgYntjb2xvcjp2YXIoLS10ZXh0KTtmb250LXNpemU6MThweH0KICAuY3Rhe2JhY2tncm91bmQ6bGluZWFyLWdyYWRpZW50KDEzNWRlZyx2YXIoLS1hY2NlbnQpLHZhcigtLWFjY2VudDIpKTtjb2xvcjojMTQxMDBhO2JvcmRlcjowO2ZvbnQ6aW5oZXJpdDtmb250LXdlaWdodDo4MDA7Zm9udC1zaXplOjE2cHg7cGFkZGluZzoxNXB4IDI2cHg7Ym9yZGVyLXJhZGl1czoxNHB4O2N1cnNvcjpwb2ludGVyO3doaXRlLXNwYWNlOm5vd3JhcH0KICAuY3RhOmRpc2FibGVke29wYWNpdHk6LjQ1O2N1cnNvcjpub3QtYWxsb3dlZH0KICAuZ2hvc3R7YmFja2dyb3VuZDp0cmFuc3BhcmVudDtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWxpbmUpO2NvbG9yOnZhcigtLXRleHQpO2ZvbnQ6aW5oZXJpdDtwYWRkaW5nOjExcHggMTZweDtib3JkZXItcmFkaXVzOjEycHg7Y3Vyc29yOnBvaW50ZXJ9CiAgZGlhbG9ne2JvcmRlcjoxcHggc29saWQgdmFyKC0tbGluZSk7YmFja2dyb3VuZDp2YXIoLS1jYXJkKTtjb2xvcjp2YXIoLS10ZXh0KTtib3JkZXItcmFkaXVzOjE4cHg7bWF4LXdpZHRoOjQ0MHB4O3dpZHRoOmNhbGMoMTAwJSAtIDMycHgpO3BhZGRpbmc6MjJweH0KICBkaWFsb2c6OmJhY2tkcm9we2JhY2tncm91bmQ6cmdiYSgwLDAsMCwuNil9IHByZXt3aGl0ZS1zcGFjZTpwcmUtd3JhcDtiYWNrZ3JvdW5kOnZhcigtLWNhcmQyKTtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWxpbmUpO2JvcmRlci1yYWRpdXM6MTJweDtwYWRkaW5nOjE0cHg7bGluZS1oZWlnaHQ6MS43O2ZvbnQtZmFtaWx5OmluaGVyaXR9CiAgLnJvd3tkaXNwbGF5OmZsZXg7Z2FwOjEwcHg7ZmxleC13cmFwOndyYXA7bWFyZ2luLXRvcDoxNHB4fQogIGRldGFpbHN7bWFyZ2luLXRvcDoxMHB4O2NvbG9yOnZhcigtLW11dGVkKTtsaW5lLWhlaWdodDoxLjZ9IHN1bW1hcnl7Y3Vyc29yOnBvaW50ZXI7Y29sb3I6dmFyKC0tdGV4dCk7Zm9udC13ZWlnaHQ6NjAwfQogIC5hZG1pbntkaXNwbGF5Om5vbmV9LmFkbWluLm9wZW57ZGlzcGxheTpibG9ja30KICAuYWRtaW4gLmdyaWR7Z3JpZC10ZW1wbGF0ZS1jb2x1bW5zOnJlcGVhdChhdXRvLWZpbGwsbWlubWF4KDE4MHB4LDFmcikpfQogIGZvb3Rlcntjb2xvcjp2YXIoLS1tdXRlZCk7Zm9udC1zaXplOjEyLjVweDtsaW5lLWhlaWdodDoxLjc7bWFyZ2luLXRvcDoyMnB4O3RleHQtYWxpZ246Y2VudGVyfQogIC5vcmRlcntib3JkZXI6MXB4IHNvbGlkIHZhcigtLWxpbmUpO2JhY2tncm91bmQ6dmFyKC0tY2FyZDIpO2JvcmRlci1yYWRpdXM6MTRweDtwYWRkaW5nOjE0cHg7bWFyZ2luLXRvcDoxMnB4O2xpbmUtaGVpZ2h0OjEuNztmb250LXNpemU6MTRweH0KICAuc3RhdHVze2ZvbnQtd2VpZ2h0OjgwMDtjb2xvcjp2YXIoLS1hY2NlbnQpfSAuc21hbGx7cGFkZGluZzo4cHggMTJweDtmb250LXNpemU6MTRweDtib3JkZXItcmFkaXVzOjEwcHh9CiAgbGFiZWx7bWFyZ2luLXRvcDoxMnB4fQo8L3N0eWxlPgo8L2hlYWQ+Cjxib2R5Pgo8ZGl2IGNsYXNzPSJ3cmFwIj4KICA8aGVhZGVyPgogICAgPGRpdiBjbGFzcz0ibG9nbyI+8J+SjiA8c3BhbiBpZD0ic2hvcE5hbWUiPlNvamliPC9zcGFuPiBUb3AgVXA8L2Rpdj4KICAgIDxkaXYgc3R5bGU9ImRpc3BsYXk6ZmxleDtnYXA6OHB4O2FsaWduLWl0ZW1zOmNlbnRlciI+PHNwYW4gY2xhc3M9ImJhZGdlIiBpZD0ibW9kZUJhZGdlIj7gprjgpr/gpq7gp4HgprLgp4fgprbgpqgg4Kau4KeL4KahPC9zcGFuPgogICAgPGJ1dHRvbiBjbGFzcz0iZ2hvc3QiIGlkPSJhZG1pbkJ0biIgdHlwZT0iYnV0dG9uIj7gpoXgp43gpq/gpr7gpqHgpq7gpr/gpqg8L2J1dHRvbj48L2Rpdj4KICA8L2hlYWRlcj4KCiAgPHNlY3Rpb24gY2xhc3M9Imhlcm8iPgogICAgPGgxPkZyZWUgRmlyZSDgpqHgpr7gpq/gprzgpq7gpqjgp43gpqEg4Kaf4KaqLeCmhuCmqjwvaDE+CiAgICA8cD5QbGF5ZXIgVUlEIOCmpuCmv+CmqCwg4Kaq4KeN4Kav4Ka+4KaV4KeH4KacIOCmrOCnh+Cmm+CnhyDgpqjgpr/gpqgsIOCmquCnh+CmruCnh+CmqOCnjeCmnyDgppXgprDgp4cgVHJ4SUQg4Kam4Ka/4KaoIOKAlCDgpoXgprDgp43gpqHgpr7gprAg4Kac4Kau4Ka+IOCmueCmrOCnh+ClpCDgpqrgp4fgpq7gp4fgpqjgp43gpp8g4Kav4Ka+4Kaa4Ka+4KaH4Kav4Ka84KeH4KawIOCmquCmsCDgpqHgp4fgprLgpr/gpq3gpr7gprDgpr8g4Kam4KeH4KaT4Kav4Ka84Ka+IOCmueCmrOCnh+ClpDwvcD4KICA8L3NlY3Rpb24+CgogIDxzZWN0aW9uIGNsYXNzPSJjYXJkIGFkbWluIiBpZD0iYWRtaW4iPgogICAgPGgyPuCmheCnjeCmr+CmvuCmoeCmruCmv+CmqCDigJQg4KaF4Kaw4KeN4Kah4Ka+4KawIOCmquCmsOCmv+CmmuCmvuCmsuCmqOCmvjwvaDI+CiAgICA8bGFiZWwgZm9yPSJhZG1pblRva2VuIj7gpoXgp43gpq/gpr7gpqHgpq7gpr/gpqgg4Kaf4KeL4KaV4KeH4KaoPC9sYWJlbD4KICAgIDxpbnB1dCB0eXBlPSJwYXNzd29yZCIgaWQ9ImFkbWluVG9rZW4iIHBsYWNlaG9sZGVyPSLgprjgpr7gprDgp43gpq3gpr7gprDgp4cg4Ka44KeH4KafIOCmleCmsOCmviBBRE1JTl9UT0tFTiI+CiAgICA8ZGl2IGNsYXNzPSJyb3ciPjxidXR0b24gY2xhc3M9ImN0YSIgaWQ9ImxvYWRPcmRlcnMiIHR5cGU9ImJ1dHRvbiI+4KaF4Kaw4KeN4Kah4Ka+4KawIOCmsuCni+CmoSDgppXgprDgp4Hgpqg8L2J1dHRvbj48L2Rpdj4KICAgIDxwIGNsYXNzPSJoaW50Ij7gpqfgpr7gpqo6IOCmquCnjeCmsOCmpeCmruCnhyDgpqrgp4fgpq7gp4fgpqjgp43gpp8g4Kav4Ka+4Kaa4Ka+4KaHIOCmleCmsOCngeCmqCDihpIg4Kak4Ka+4Kaw4Kaq4KawIOCmuOCmv+CmruCngeCmsuCnh+CmtuCmqCDgpqHgp4fgprLgpr/gpq3gpr7gprDgpr8gKOCmn+Cnh+CmuOCnjeCmnykg4KaF4Kal4Kas4Ka+IOCmqOCmv+CmnOCnhyDgpp/gpqot4KaG4KaqIOCmleCmsOCnhyDigJzgpq7gp43gpq/gpr7gpqjgp4Hgpq/gprzgpr7gprIg4Kah4KeH4Kay4Ka/4Kat4Ka+4Kaw4Ka/4oCdIOCmmuCmv+CmueCnjeCmqOCmv+CmpCDgppXgprDgp4HgpqjgpaQg4Kam4KeL4KaV4Ka+4Kao4KeH4KawIOCmqOCmvuCmriwg4Kam4Ka+4KauIOCmkyDgpqrgp4fgpq7gp4fgpqjgp43gpp8g4Kao4Kau4KeN4Kas4KawIOCmrOCmpuCmsuCmvuCmpOCnhyBjb25maWcuanMg4Kar4Ka+4KaH4Kay4Kaf4Ka/IOCmj+CmoeCmv+CmnyDgppXgprDgp4HgpqjgpaQ8L3A+CiAgICA8ZGl2IGlkPSJhZG1pbk9yZGVycyI+PC9kaXY+CiAgPC9zZWN0aW9uPgoKICA8c2VjdGlvbiBjbGFzcz0iY2FyZCI+CiAgICA8aDI+PGk+4KenPC9pPlBsYXllciBVSUQg4Kam4Ka/4KaoPC9oMj4KICAgIDxsYWJlbCBmb3I9InVpZCI+RnJlZSBGaXJlIFBsYXllciBVSUQ8L2xhYmVsPgogICAgPGlucHV0IHR5cGU9InRleHQiIGlkPSJ1aWQiIGlucHV0bW9kZT0ibnVtZXJpYyIgYXV0b2NvbXBsZXRlPSJvZmYiIHBsYWNlaG9sZGVyPSLgpq/gp4fgpq7gpqg6IDEyMzQ1Njc4OSI+CiAgICA8ZGl2IGNsYXNzPSJoaW50Ij7gppfgp4fgpq7gp4fgprAg4Kaq4KeN4Kaw4KeL4Kar4Ka+4KaH4Kay4KeHIOCmqOCmvuCmruCnh+CmsCDgpqjgpr/gpprgp4cgVUlEIOCmquCmvuCmrOCnh+CmqOClpCDgpq3gp4HgprIgVUlEIOCmpuCmv+CmsuCnhyDgpqHgpr7gpq/gprzgpq7gpqjgp43gpqEg4KaF4Kao4KeN4KavIOCmheCnjeCmr+CmvuCmleCmvuCmieCmqOCnjeCmn+CnhyDgpq/gp4fgpqTgp4cg4Kaq4Ka+4Kaw4KeHIOKAlCDgpq3gpr7gprLgp4sg4KaV4Kaw4KeHIOCmruCmv+CmsuCmv+Cmr+CmvOCnhyDgpqjgpr/gpqjgpaQ8L2Rpdj4KICAgIDxkaXYgY2xhc3M9ImVyciIgaWQ9InVpZEVyciI+4Ka44Kag4Ka/4KaVIFVJRCDgpqbgpr/gpqggKOCmtuCngeCmp+CngSDgprjgpoLgppbgp43gpq/gpr4sIOCmleCmruCmquCmleCnjeCmt+CnhyDgp6sg4Kah4Ka/4Kac4Ka/4KafKeClpDwvZGl2PgogIDwvc2VjdGlvbj4KCiAgPHNlY3Rpb24gY2xhc3M9ImNhcmQiPgogICAgPGgyPjxpPuCnqDwvaT7gpqrgp43gpq/gpr7gppXgp4fgppwg4Kas4KeH4Kab4KeHIOCmqOCmv+CmqDwvaDI+CiAgICA8ZGl2IGNsYXNzPSJncmlkIiBpZD0icGFja3MiPjwvZGl2PgogIDwvc2VjdGlvbj4KCiAgPHNlY3Rpb24gY2xhc3M9ImNhcmQiPgogICAgPGgyPjxpPuCnqTwvaT7gpqrgp4fgpq7gp4fgpqjgp43gpp/gp4fgprAg4Kau4Ka+4Kan4KeN4Kav4KauPC9oMj4KICAgIDxkaXYgY2xhc3M9InBheSIgaWQ9InBheXMiPgogICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgZGF0YS1wYXk9IuCmrOCmv+CmleCmvuCmtiI+4Kas4Ka/4KaV4Ka+4Ka2PC9idXR0b24+CiAgICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIiBkYXRhLXBheT0i4Kao4KaX4KamIj7gpqjgppfgpqY8L2J1dHRvbj4KICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGRhdGEtcGF5PSLgprDgppXgp4fgpp8iPuCmsOCmleCnh+CmnzwvYnV0dG9uPgogICAgPC9kaXY+CiAgICA8cCBjbGFzcz0iaGludCIgaWQ9InBheUhpbnQiPuCmruCmvuCmp+CnjeCmr+CmriDgpqzgp4fgppvgp4cg4Kao4Ka/4Kay4KeHIOCmquCmvuCmoOCmvuCmqOCni+CmsCDgpqjgpq7gp43gpqzgprAg4KaP4KaW4Ka+4Kao4KeHIOCmpuCnh+CmluCmvuCmrOCnh+ClpDwvcD4KICAgIDxsYWJlbCBmb3I9InBob25lIj7gpobgpqrgpqjgpr7gprAg4Kau4KeL4Kas4Ka+4KaH4KayIOCmqOCmruCnjeCmrOCmsDwvbGFiZWw+CiAgICA8aW5wdXQgdHlwZT0idGVsIiBpZD0icGhvbmUiIGF1dG9jb21wbGV0ZT0idGVsIiBwbGFjZWhvbGRlcj0iMDFYWFhYWFhYWFgiPgogICAgPGxhYmVsIGZvcj0ic2VuZGVyIj7gpq/gp4cg4Kao4Kau4KeN4Kas4KawIOCmpeCnh+CmleCnhyDgpp/gpr7gppXgpr4g4Kaq4Ka+4Kag4Ka/4Kav4Ka84KeH4Kab4KeH4KaoPC9sYWJlbD4KICAgIDxpbnB1dCB0eXBlPSJ0ZWwiIGlkPSJzZW5kZXIiIHBsYWNlaG9sZGVyPSIwMVhYWFhYWFhYWCI+CiAgICA8bGFiZWwgZm9yPSJ0cnhpZCI+4Kaq4KeH4Kau4KeH4Kao4KeN4Kaf4KeH4KawIFRyeElEPC9sYWJlbD4KICAgIDxpbnB1dCB0eXBlPSJ0ZXh0IiBpZD0idHJ4aWQiIGF1dG9jb21wbGV0ZT0ib2ZmIiBwbGFjZWhvbGRlcj0i4Kav4KeH4Kau4KaoOiA5SFg3SzJMTU5QIj4KICAgIDxkaXYgY2xhc3M9ImVyciIgaWQ9ImZvcm1FcnIiPjwvZGl2PgogIDwvc2VjdGlvbj4KCiAgPHNlY3Rpb24gY2xhc3M9ImNhcmQiPgogICAgPGgyPuCmheCmsOCnjeCmoeCmvuCmsOCnh+CmsCDgpoXgpqzgprjgp43gpqXgpr4g4Kam4KeH4KaW4KeB4KaoPC9oMj4KICAgIDxsYWJlbCBmb3I9ImNoZWNrSWQiPuCmheCmsOCnjeCmoeCmvuCmsCDgpqjgpq7gp43gpqzgprA8L2xhYmVsPgogICAgPGlucHV0IHR5cGU9InRleHQiIGlkPSJjaGVja0lkIiBwbGFjZWhvbGRlcj0iT1JELVhYWFhYWCI+CiAgICA8bGFiZWwgZm9yPSJjaGVja1Bob25lIj7gpq7gp4vgpqzgpr7gpofgprIg4Kao4Kau4KeN4Kas4KawPC9sYWJlbD4KICAgIDxpbnB1dCB0eXBlPSJ0ZWwiIGlkPSJjaGVja1Bob25lIiBwbGFjZWhvbGRlcj0iMDFYWFhYWFhYWFgiPgogICAgPGRpdiBjbGFzcz0icm93Ij48YnV0dG9uIGNsYXNzPSJnaG9zdCIgaWQ9ImNoZWNrQnRuIiB0eXBlPSJidXR0b24iPuCmheCmrOCmuOCnjeCmpeCmviDgpqbgp4fgppbgp4Hgpqg8L2J1dHRvbj48L2Rpdj4KICAgIDxkaXYgaWQ9ImNoZWNrUmVzdWx0Ij48L2Rpdj4KICA8L3NlY3Rpb24+CgogIDxzZWN0aW9uIGNsYXNzPSJjYXJkIj4KICAgIDxoMj7gppXgp4Dgpq3gpr7gpqzgp4cg4KaF4Kaw4KeN4Kah4Ka+4KawIOCmleCmsOCmrOCnh+CmqDwvaDI+CiAgICA8ZGl2IGNsYXNzPSJzdGVwcyI+CiAgICAgIDxkaXY+PGI+4KenLiBVSUQg4KaTIOCmquCnjeCmr+CmvuCmleCnh+CmnDwvYj7gpongpqrgprDgp4cgVUlEIOCmsuCmv+CmluCnhyDgpqrgppvgpqjgp43gpqbgp4fgprAg4Kah4Ka+4Kav4Ka84Kau4Kao4KeN4KahIOCmquCnjeCmr+CmvuCmleCnh+CmnCDgprjgpr/gprLgp4fgppXgp43gpp8g4KaV4Kaw4KeB4Kao4KWkPC9kaXY+CiAgICAgIDxkaXY+PGI+4KeoLiDgpqrgp4fgpq7gp4fgpqjgp43gpp88L2I+4Kas4Ka/4KaV4Ka+4Ka2L+CmqOCml+Cmpi/gprDgppXgp4fgpp/gp4cg4Kaf4Ka+4KaV4Ka+IOCmquCmvuCmoOCmv+Cmr+CmvOCnhyBUcnhJRCDgpp/gpr4g4KaF4Kaw4KeN4Kah4Ka+4Kaw4KeHIOCmpuCmv+CmqOClpDwvZGl2PgogICAgICA8ZGl2PjxiPuCnqS4g4Kav4Ka+4Kaa4Ka+4KaHIOCmkyDgpqHgp4fgprLgpr/gpq3gpr7gprDgpr88L2I+4Kam4KeL4KaV4Ka+4KaoIOCmquCnh+CmruCnh+CmqOCnjeCmnyDgpq/gpr7gpprgpr7gpocg4KaV4Kaw4KeHIOCmoeCnh+CmsuCmv+CmreCmvuCmsOCmvyDgpqbgp4fgpqzgp4c7IOCmheCmsOCnjeCmoeCmvuCmsCDgpqjgpq7gp43gpqzgprAg4Kam4Ka/4Kav4Ka84KeHIOCmheCmrOCmuOCnjeCmpeCmviDgpqbgp4fgppbgpqTgp4cg4Kaq4Ka+4Kaw4Kas4KeH4Kao4KWkPC9kaXY+CiAgICA8L2Rpdj4KICAgIDxkZXRhaWxzPjxzdW1tYXJ5PuCmoeCmvuCmr+CmvOCmruCmqOCnjeCmoSDgpqrgp4fgpqTgp4cg4KaV4Kak4KaV4KeN4Ka34KajIOCmsuCmvuCml+Cnhz88L3N1bW1hcnk+4Ka44Ka+4Kan4Ka+4Kaw4Kaj4KakIOCmquCnh+CmruCnh+CmqOCnjeCmnyDgpqjgpr/gprbgp43gpprgpr/gpqQg4Ka54KaT4Kav4Ka84Ka+4KawIOCmquCmsCDgppXgpq/gprzgp4fgppUg4Kau4Ka/4Kao4Ka/4Kaf4KeH4KawIOCmruCmp+CnjeCmr+Cnh+ClpCDgpqbgp4fgprDgpr8g4Ka54Kay4KeHIOCmheCmsOCnjeCmoeCmvuCmsCDgpqjgpq7gp43gpqzgprDgprjgprkg4Kam4KeL4KaV4Ka+4Kao4KeHIOCmnOCmvuCmqOCmvuCmqOClpDwvZGV0YWlscz4KICAgIDxkZXRhaWxzPjxzdW1tYXJ5PuCmreCngeCmsiBVSUQg4Kam4Ka/4Kay4KeHIOCmleCngCDgprngpqzgp4c/PC9zdW1tYXJ5PuCmn+Cmqi3gpobgpqog4Ka54Kav4Ka84KeHIOCml+Cnh+CmsuCnhyDgprjgpr7gpqfgpr7gprDgpqPgpqQg4Kar4KeH4Kaw4KakIOCmhuCmqOCmviDgpq/gpr7gpq/gprwg4Kao4Ka+LCDgpqTgpr7gpocg4KaF4Kaw4KeN4Kah4Ka+4Kaw4KeH4KawIOCmhuCml+CnhyBVSUQg4KaG4Kas4Ka+4KawIOCmruCmv+CmsuCmv+Cmr+CmvOCnhyDgpqjgpr/gpqjgpaQ8L2RldGFpbHM+CiAgPC9zZWN0aW9uPgoKICA8Zm9vdGVyPuCmj+Cmn+CmvyBHYXJlbmEgLyBGcmVlIEZpcmUt4KaP4KawIOCmheCmq+Cmv+CmuOCmv+Cmr+CmvOCmvuCmsiDgpoXgp43gpq/gpr7gpqog4Kao4Kav4Ka84KWkIOCmuOCmv+CmruCngeCmsuCnh+CmtuCmqCDgpq7gp4vgpqHgp4cg4KaG4Ka44KayIOCmoeCmvuCmr+CmvOCmruCmqOCnjeCmoSDgpqrgpr7gpqDgpr7gpqjgp4sg4Ka54Kav4Ka8IOCmqOCmviDigJQg4Ka24KeB4Kan4KeBIOCmn+Cnh+CmuOCnjeCmn+Cmv+CmguCmr+CmvOCnh+CmsCDgppzgpqjgp43gpq/gpaQ8L2Zvb3Rlcj4KPC9kaXY+Cgo8ZGl2IGNsYXNzPSJiYXIiPjxkaXYgY2xhc3M9ImJhci1pbiI+CiAgPGRpdiBjbGFzcz0idG90YWwiIGlkPSJzdW1tYXJ5Ij7gpqrgp43gpq/gpr7gppXgp4fgppwg4Kas4KeH4Kab4KeHIOCmqOCmv+CmqDwvZGl2PgogIDxidXR0b24gY2xhc3M9ImN0YSIgaWQ9Im9yZGVyQnRuIiB0eXBlPSJidXR0b24iIGRpc2FibGVkPuCmheCmsOCnjeCmoeCmvuCmsCDgppXgprDgp4Hgpqg8L2J1dHRvbj4KPC9kaXY+PC9kaXY+Cgo8ZGlhbG9nIGlkPSJkbGciPgogIDxoMiBzdHlsZT0ibWFyZ2luLXRvcDowIj7inIUg4KaF4Kaw4KeN4Kah4Ka+4KawIOCmnOCmruCmviDgprngpq/gprzgp4fgppvgp4c8L2gyPgogIDxwcmUgaWQ9Im9yZGVyVGV4dCI+PC9wcmU+CiAgPHAgY2xhc3M9ImhpbnQiPuCmheCmsOCnjeCmoeCmvuCmsCDgpqjgpq7gp43gpqzgprDgpp/gpr4g4Kaw4KeH4KaW4KeHIOCmpuCmv+CmqCDigJQg4KaJ4Kaq4Kaw4KeH4KawIOKAnOCmheCmsOCnjeCmoeCmvuCmsOCnh+CmsCDgpoXgpqzgprjgp43gpqXgpr7igJ0g4KaF4KaC4Ka24KeHIOCmruCni+CmrOCmvuCmh+CmsiDgpqjgpq7gp43gpqzgprDgprjgprkg4Kam4Ka/4Kay4KeHIOCmheCmrOCmuOCnjeCmpeCmviDgpqbgp4fgppbgpqTgp4cg4Kaq4Ka+4Kaw4Kas4KeH4Kao4KWkPC9wPgogIDxkaXYgY2xhc3M9InJvdyI+CiAgICA8YnV0dG9uIGNsYXNzPSJjdGEiIGlkPSJjb3B5QnRuIiB0eXBlPSJidXR0b24iPuCmleCmquCmvyDgppXgprDgp4Hgpqg8L2J1dHRvbj4KICAgIDxidXR0b24gY2xhc3M9Imdob3N0IiBpZD0iY2xvc2VCdG4iIHR5cGU9ImJ1dHRvbiI+4Kas4Kao4KeN4KanIOCmleCmsOCngeCmqDwvYnV0dG9uPgogIDwvZGl2Pgo8L2RpYWxvZz4KCjxzY3JpcHQ+Ci8vID09PT09IOCmoeCnh+CmruCniyDgpqrgp43gpq/gpr7gppXgp4fgppwg4KaTIOCmpuCmvuCmriDigJQg4pqZ77iPIOCmuOCnh+Cmn+Cmv+CmguCmuCDgpqXgp4fgppXgp4fgppMg4Kas4Kam4Kay4Ka+4Kao4KeLIOCmr+CmvuCmr+CmvCA9PT09PQpjb25zdCBERUZBVUxUUyA9IHsKICBzaG9wOiAiU29qaWIiLCBia2FzaDogIiIsIG5hZ2FkOiAiIiwKICBwYWNrczogWwogICAge25hbWU6IjI1IOCmoeCmvuCmr+CmvOCmruCmqOCnjeCmoSIsIHByaWNlOjM1fSwge25hbWU6IjUwIOCmoeCmvuCmr+CmvOCmruCmqOCnjeCmoSIsIHByaWNlOjcwfSwKICAgIHtuYW1lOiIxMTUg4Kah4Ka+4Kav4Ka84Kau4Kao4KeN4KahIiwgcHJpY2U6MTUwLCB0YWc6IuCmnOCmqOCmquCnjeCmsOCmv+Cmr+CmvCJ9LCB7bmFtZToiMjQwIOCmoeCmvuCmr+CmvOCmruCmqOCnjeCmoSIsIHByaWNlOjMwMH0sCiAgICB7bmFtZToiMzU1IOCmoeCmvuCmr+CmvOCmruCmqOCnjeCmoSIsIHByaWNlOjQ1MH0sIHtuYW1lOiI0ODAg4Kah4Ka+4Kav4Ka84Kau4Kao4KeN4KahIiwgcHJpY2U6NjAwfSwKICAgIHtuYW1lOiI2MTAg4Kah4Ka+4Kav4Ka84Kau4Kao4KeN4KahIiwgcHJpY2U6NzYwLCB0YWc6IuCmuOCnh+CmsOCmviDgpoXgpqvgpr7gprAifSwge25hbWU6IjEyNDAg4Kah4Ka+4Kav4Ka84Kau4Kao4KeN4KahIiwgcHJpY2U6MTUyMH0sCiAgICB7bmFtZToiV2Vla2x5IE1lbWJlcnNoaXAiLCBwcmljZToxNjB9LCB7bmFtZToiTW9udGhseSBNZW1iZXJzaGlwIiwgcHJpY2U6ODAwfQogIF0KfTsKbGV0IGNmZzsKdHJ5IHsgY2ZnID0gSlNPTi5wYXJzZShsb2NhbFN0b3JhZ2UuZ2V0SXRlbSgidG9wdXBDZmciKSkgfHwgc3RydWN0dXJlZENsb25lKERFRkFVTFRTKTsgfQpjYXRjaChlKXsgY2ZnID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRTKTsgfQpsZXQgc2VsUGFjayA9IC0xLCBzZWxQYXkgPSAiIjsKY29uc3QgJCA9IGlkID0+IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTsKCmZ1bmN0aW9uIHJlbmRlcigpewogICQoInNob3BOYW1lIikudGV4dENvbnRlbnQgPSBjZmcuc2hvcCB8fCAiU29qaWIiOwogICQoInBhY2tzIikuaW5uZXJIVE1MID0gY2ZnLnBhY2tzLm1hcCgocCxpKT0+CiAgICBgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGNsYXNzPSJwYWNrICR7aT09PXNlbFBhY2s/J3NlbCc6Jyd9IiBkYXRhLWk9IiR7aX0iPgogICAgICAgJHtwLnRhZz9gPGRpdiBjbGFzcz0idGFnIj7imIUgJHtwLnRhZ308L2Rpdj5gOiIifQogICAgICAgPGRpdiBjbGFzcz0iZCI+8J+SjiAke3AubmFtZX08L2Rpdj48ZGl2IGNsYXNzPSJwIj7gp7Mke3AucHJpY2V9PC9kaXY+PC9idXR0b24+YCkuam9pbigiIik7CiAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgiLnBhY2siKS5mb3JFYWNoKGI9PmIub25jbGljaz0oKT0+e3NlbFBhY2s9K2IuZGF0YXNldC5pO3JlbmRlcigpO30pOwogIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoIiNwYXlzIGJ1dHRvbiIpLmZvckVhY2goYj0+ewogICAgYi5jbGFzc0xpc3QudG9nZ2xlKCJzZWwiLCBiLmRhdGFzZXQucGF5PT09c2VsUGF5KTsKICAgIGIub25jbGljaz0oKT0+e3NlbFBheT1iLmRhdGFzZXQucGF5O3JlbmRlcigpO307CiAgfSk7CiAgY29uc3QgbnVtID0gc2VsUGF5PT09IuCmrOCmv+CmleCmvuCmtiIgPyBjZmcuYmthc2ggOiBzZWxQYXk9PT0i4Kao4KaX4KamIiA/IGNmZy5uYWdhZCA6IHNlbFBheT09PSLgprDgppXgp4fgpp8iID8gKGNmZy5yb2NrZXR8fCIiKSA6ICIiOwogICQoInBheUhpbnQiKS50ZXh0Q29udGVudCA9ICFzZWxQYXkgPyAi4Kau4Ka+4Kan4KeN4Kav4KauIOCmrOCnh+Cmm+CnhyDgpqjgpr/gprLgp4cg4Kaq4Ka+4Kag4Ka+4Kao4KeL4KawIOCmqOCmruCnjeCmrOCmsCDgpo/gppbgpr7gpqjgp4cg4Kam4KeH4KaW4Ka+4Kas4KeH4KWkIgogICAgOiBudW0gPyBgJHtzZWxQYXl9IOCmqOCmruCnjeCmrOCmsDogJHtudW19IOKAlCDgpo/gpocg4Kao4Kau4KeN4Kas4Kaw4KeHIOCmn+CmvuCmleCmviDgpqrgpr7gpqDgpr/gpq/gprzgp4cgVHJ4SUQg4Kam4Ka/4Kao4KWkYAogICAgOiBgJHtzZWxQYXl9IOCmqOCmruCnjeCmrOCmsCDgpo/gppbgpqjgp4sg4Kas4Ka44Ka+4Kao4KeLIOCmueCmr+CmvOCmqOCmvyDigJQgY29uZmlnLmpzIOCmq+CmvuCmh+CmsuCnhyDgpqzgprjgpr7gpqjgpaRgOwogIGNvbnN0IHVpZE9rID0gL15cZHs1LH0kLy50ZXN0KCQoInVpZCIpLnZhbHVlLnRyaW0oKSk7CiAgJCgidWlkRXJyIikuc3R5bGUuZGlzcGxheSA9ICgkKCJ1aWQiKS52YWx1ZSAmJiAhdWlkT2spID8gImJsb2NrIiA6ICJub25lIjsKICBjb25zdCByZWFkeSA9IHVpZE9rICYmIHNlbFBhY2s+PTAgJiYgc2VsUGF5ICYmCiAgICAvXltcZCtcLVxzXXs4LH0kLy50ZXN0KCgkKCJwaG9uZSIpfHx7fSkudmFsdWUgfHwgIiIpICYmICgoJCgidHJ4aWQiKXx8e30pLnZhbHVlIHx8ICIiKS50cmltKCk7CiAgJCgib3JkZXJCdG4iKS5kaXNhYmxlZCA9ICFyZWFkeTsKICAkKCJzdW1tYXJ5IikuaW5uZXJIVE1MID0gc2VsUGFjaz49MAogICAgPyBgJHtjZmcucGFja3Nbc2VsUGFja10ubmFtZX0ke3NlbFBheT9gIMK3ICR7c2VsUGF5fWA6IiJ9PGJyPjxiPuCmruCni+CmnyDgp7Mke2NmZy5wYWNrc1tzZWxQYWNrXS5wcmljZX08L2I+YAogICAgOiAi4Kaq4KeN4Kav4Ka+4KaV4KeH4KacIOCmrOCnh+Cmm+CnhyDgpqjgpr/gpqgiOwp9CiQoInVpZCIpLmFkZEV2ZW50TGlzdGVuZXIoImlucHV0IiwgcmVuZGVyKTsKCiQoIm9yZGVyQnRuIikub25jbGljayA9ICgpID0+IHsKICBjb25zdCBwID0gY2ZnLnBhY2tzW3NlbFBhY2tdOwogIGNvbnN0IG9pZCA9ICJPUkQtIiArIERhdGUubm93KCkudG9TdHJpbmcoMzYpLnRvVXBwZXJDYXNlKCkuc2xpY2UoLTYpOwogICQoIm9yZGVyVGV4dCIpLnRleHRDb250ZW50ID0KYPCfm5Ig4Kao4Kak4KeB4KaoIOCmheCmsOCnjeCmoeCmvuCmsCAoJHtvaWR9KQrgpqbgp4vgppXgpr7gpqg6ICR7Y2ZnLnNob3B9IFRvcCBVcApQbGF5ZXIgVUlEOiAkeyQoInVpZCIpLnZhbHVlLnRyaW0oKX0K4Kaq4KeN4Kav4Ka+4KaV4KeH4KacOiAke3AubmFtZX0K4Kam4Ka+4KauOiDgp7Mke3AucHJpY2V9CuCmquCnh+CmruCnh+CmqOCnjeCmnzogJHtzZWxQYXl9ClRyeElEOiAo4Kaq4KeH4Kau4KeH4Kao4KeN4Kaf4KeH4KawIOCmquCmsCDgprLgpr/gppbgp4HgpqgpYDsKICAkKCJkbGciKS5zaG93TW9kYWwoKTsKfTsKJCgiY29weUJ0biIpLm9uY2xpY2sgPSBhc3luYyAoKSA9PiB7CiAgdHJ5IHsgYXdhaXQgbmF2aWdhdG9yLmNsaXBib2FyZC53cml0ZVRleHQoJCgib3JkZXJUZXh0IikudGV4dENvbnRlbnQpOyAkKCJjb3B5QnRuIikudGV4dENvbnRlbnQ9IuCmleCmquCmvyDgprngpq/gprzgp4fgppvgp4cg4pyTIjsgfQogIGNhdGNoKGUpeyAkKCJjb3B5QnRuIikudGV4dENvbnRlbnQ9IuCmleCmquCmvyDgprngpq/gprzgpqjgpr8g4oCUIOCmsuCnh+CmluCmvuCmn+CmviDgprjgpr/gprLgp4fgppXgp43gpp8g4KaV4Kaw4KeHIOCmleCmquCmvyDgppXgprDgp4HgpqgiOyB9CiAgc2V0VGltZW91dCgoKT0+JCgiY29weUJ0biIpLnRleHRDb250ZW50PSLgppXgpqrgpr8g4KaV4Kaw4KeB4KaoIiwgMjAwMCk7Cn07CiQoImNsb3NlQnRuIikub25jbGljayA9ICgpID0+ICQoImRsZyIpLmNsb3NlKCk7CgovLyA9PT09PSDgpoXgp43gpq/gpr7gpqHgpq7gpr/gpqgg4Kaq4KeN4Kav4Ka+4Kao4KeH4KayIOCmluCni+CmsuCmvi/gpqzgpqjgp43gpqcgPT09PT0KJCgiYWRtaW5CdG4iKS5vbmNsaWNrID0gKCkgPT4gewogIGNvbnN0IGEgPSAkKCJhZG1pbiIpOyBhLmNsYXNzTGlzdC50b2dnbGUoIm9wZW4iKTsKICBpZiAoYS5jbGFzc0xpc3QuY29udGFpbnMoIm9wZW4iKSkgYS5zY3JvbGxJbnRvVmlldyh7YmVoYXZpb3I6InNtb290aCJ9KTsKfTsKcmVuZGVyKCk7Cjwvc2NyaXB0Pgo8c2NyaXB0PgovLyA9PT09PSDgprjgpr7gprDgp43gpq3gpr7gprAg4Ka44KaC4Kav4KeL4KaXOiDgppXgpqjgpqvgpr/gppcsIOCmheCmsOCnjeCmoeCmvuCmsCwg4KaF4Kas4Ka44KeN4Kal4Ka+LCDgpoXgp43gpq/gpr7gpqHgpq7gpr/gpqggPT09PT0KY29uc3QgZXNjID0gcyA9PiBTdHJpbmcocyA/PyAnJykucmVwbGFjZSgvWyY8PiInXS9nLCBjID0+ICh7JyYnOicmYW1wOycsJzwnOicmbHQ7JywnPic6JyZndDsnLCciJzonJnF1b3Q7JywiJyI6JyYjMzk7J31bY10pKTsKbGV0IHNlcnZlclBhY2tzID0gW107Cihhc3luYyAoKSA9PiB7CiAgdHJ5IHsKICAgIGNvbnN0IHIgPSBhd2FpdCBmZXRjaCgnL2FwaS9jb25maWcnKTsKICAgIGlmICghci5vaykgdGhyb3cgbmV3IEVycm9yKCk7CiAgICBjb25zdCBzYyA9IGF3YWl0IHIuanNvbigpOwogICAgc2VydmVyUGFja3MgPSBzYy5wYWNrYWdlczsKICAgIGNmZyA9IHsKICAgICAgc2hvcDogc2Muc2hvcE5hbWUucmVwbGFjZSgvIFRvcCBVcCQvaSwgJycpLAogICAgICBia2FzaDogc2MucGF5bWVudE51bWJlcnNbJ+CmrOCmv+CmleCmvuCmtiddIHx8ICcnLAogICAgICBuYWdhZDogc2MucGF5bWVudE51bWJlcnNbJ+CmqOCml+CmpiddIHx8ICcnLAogICAgICByb2NrZXQ6IHNjLnBheW1lbnROdW1iZXJzWyfgprDgppXgp4fgpp8nXSB8fCAnJywKICAgICAgcGFja3M6IHNjLnBhY2thZ2VzCiAgICB9OwogICAgJCgnbW9kZUJhZGdlJykudGV4dENvbnRlbnQgPSBzYy5kZWxpdmVyeU1vZGUgPT09ICdBUEknID8gJ0FQSSDgpq7gp4vgpqEnIDogJ+CmuOCmv+CmruCngeCmsuCnh+CmtuCmqCDgpq7gp4vgpqEnOwogICAgcmVuZGVyKCk7CiAgfSBjYXRjaCAoZSkgewogICAgJCgncGF5SGludCcpLnRleHRDb250ZW50ID0gJ+CmuOCmvuCmsOCnjeCmreCmvuCmsCDgpprgprLgppvgp4cg4Kao4Ka+IOKAlCDgpoXgp43gpq/gpr7gpqrgpp/gpr8g4Ka44Ka+4Kaw4KeN4Kat4Ka+4KawIOCmpuCmv+Cmr+CmvOCnhyDgpprgpr7gprLgpr7gpqggKFJFQURNRSDgpqbgp4fgppbgp4Hgpqgp4KWkJzsKICB9Cn0pKCk7ClsncGhvbmUnLCdzZW5kZXInLCd0cnhpZCddLmZvckVhY2goaWQgPT4gJChpZCkuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCByZW5kZXIpKTsKCiQoJ29yZGVyQnRuJykub25jbGljayA9IGFzeW5jICgpID0+IHsKICAkKCdvcmRlckJ0bicpLmRpc2FibGVkID0gdHJ1ZTsKICAkKCdmb3JtRXJyJykuc3R5bGUuZGlzcGxheSA9ICdub25lJzsKICB0cnkgewogICAgY29uc3QgcGFjayA9IGNmZy5wYWNrc1tzZWxQYWNrXTsKICAgIGNvbnN0IHIgPSBhd2FpdCBmZXRjaCgnL2FwaS9vcmRlcnMnLCB7IG1ldGhvZDogJ1BPU1QnLCBoZWFkZXJzOiB7J0NvbnRlbnQtVHlwZSc6J2FwcGxpY2F0aW9uL2pzb24nfSwKICAgICAgYm9keTogSlNPTi5zdHJpbmdpZnkoeyB1aWQ6ICQoJ3VpZCcpLnZhbHVlLnRyaW0oKSwgcGFja2FnZUlkOiBwYWNrLmlkLCBwYXltZW50TWV0aG9kOiBzZWxQYXksCiAgICAgICAgcGhvbmU6ICQoJ3Bob25lJykudmFsdWUudHJpbSgpLCBzZW5kZXJOdW1iZXI6ICQoJ3NlbmRlcicpLnZhbHVlLnRyaW0oKSwgdHJ4SWQ6ICQoJ3RyeGlkJykudmFsdWUudHJpbSgpIH0pIH0pOwogICAgY29uc3QgZGF0YSA9IGF3YWl0IHIuanNvbigpOwogICAgaWYgKCFyLm9rKSB0aHJvdyBuZXcgRXJyb3IoZGF0YS5lcnJvciB8fCAn4KaF4Kaw4KeN4Kah4Ka+4KawIOCmleCmsOCmviDgpq/gpr7gpq/gprzgpqjgpr/gpaQnKTsKICAgIGNvbnN0IG8gPSBkYXRhLm9yZGVyOwogICAgJCgnb3JkZXJUZXh0JykudGV4dENvbnRlbnQgPQpg4KaF4Kaw4KeN4Kah4Ka+4KawIOCmqOCmruCnjeCmrOCmsDogJHtvLm9yZGVySWR9ClBsYXllciBVSUQ6ICR7by51aWR9CuCmquCnjeCmr+CmvuCmleCnh+CmnDogJHtvLnBhY2thZ2VOYW1lfQrgpqbgpr7gpq46IOCnsyR7by5wcmljZX0K4Kaq4KeH4Kau4KeH4Kao4KeN4KafOiAke28ucGF5bWVudE1ldGhvZH0gKFRyeElEOiAke28udHJ4SWR9KQrgpoXgpqzgprjgp43gpqXgpr46ICR7by5zdGF0dXNUZXh0fWA7CiAgICAkKCdjaGVja0lkJykudmFsdWUgPSBvLm9yZGVySWQ7ICQoJ2NoZWNrUGhvbmUnKS52YWx1ZSA9IG8ucGhvbmU7CiAgICAkKCdkbGcnKS5zaG93TW9kYWwoKTsKICB9IGNhdGNoIChlKSB7CiAgICAkKCdmb3JtRXJyJykudGV4dENvbnRlbnQgPSBlLm1lc3NhZ2U7ICQoJ2Zvcm1FcnInKS5zdHlsZS5kaXNwbGF5ID0gJ2Jsb2NrJzsKICB9IGZpbmFsbHkgeyByZW5kZXIoKTsgfQp9OwoKJCgnY2hlY2tCdG4nKS5vbmNsaWNrID0gYXN5bmMgKCkgPT4gewogIHRyeSB7CiAgICBjb25zdCByID0gYXdhaXQgZmV0Y2goJy9hcGkvb3JkZXJzLycgKyBlbmNvZGVVUklDb21wb25lbnQoJCgnY2hlY2tJZCcpLnZhbHVlLnRyaW0oKSkgKwogICAgICAnP3Bob25lPScgKyBlbmNvZGVVUklDb21wb25lbnQoJCgnY2hlY2tQaG9uZScpLnZhbHVlLnRyaW0oKSkpOwogICAgY29uc3QgZGF0YSA9IGF3YWl0IHIuanNvbigpOwogICAgaWYgKCFyLm9rKSB0aHJvdyBuZXcgRXJyb3IoZGF0YS5lcnJvcik7CiAgICBjb25zdCBvID0gZGF0YS5vcmRlcjsKICAgICQoJ2NoZWNrUmVzdWx0JykuaW5uZXJIVE1MID0gJzxkaXYgY2xhc3M9Im9yZGVyIj48Yj4nICsgZXNjKG8ub3JkZXJJZCkgKyAnPC9iPiDCtyAnICsgZXNjKG8ucGFja2FnZU5hbWUpICsKICAgICAgJyDCtyDgp7MnICsgby5wcmljZSArICc8YnI+4KaF4Kas4Ka44KeN4Kal4Ka+OiA8c3BhbiBjbGFzcz0ic3RhdHVzIj4nICsgZXNjKG8uc3RhdHVzVGV4dCkgKyAnPC9zcGFuPjwvZGl2Pic7CiAgfSBjYXRjaCAoZSkgewogICAgJCgnY2hlY2tSZXN1bHQnKS5pbm5lckhUTUwgPSAnPGRpdiBjbGFzcz0ib3JkZXIiPicgKyBlc2MoZS5tZXNzYWdlIHx8ICfgpoXgprDgp43gpqHgpr7gprAg4Kaq4Ka+4KaT4Kav4Ka84Ka+IOCmr+CmvuCmr+CmvOCmqOCmv+ClpCcpICsgJzwvZGl2Pic7CiAgfQp9OwoKYXN5bmMgZnVuY3Rpb24gYWRtaW5GZXRjaChwYXRoLCBvcHRzKSB7CiAgb3B0cyA9IG9wdHMgfHwge307CiAgY29uc3QgciA9IGF3YWl0IGZldGNoKHBhdGgsIE9iamVjdC5hc3NpZ24oe30sIG9wdHMsIHsgaGVhZGVyczogT2JqZWN0LmFzc2lnbigKICAgIHsnQ29udGVudC1UeXBlJzonYXBwbGljYXRpb24vanNvbicsICd4LWFkbWluLXRva2VuJzogJCgnYWRtaW5Ub2tlbicpLnZhbHVlLnRyaW0oKX0sIG9wdHMuaGVhZGVycyB8fCB7fSkgfSkpOwogIGNvbnN0IGRhdGEgPSBhd2FpdCByLmpzb24oKS5jYXRjaCgoKSA9PiAoe30pKTsKICBpZiAoIXIub2spIHRocm93IG5ldyBFcnJvcihkYXRhLmVycm9yIHx8ICfgprjgpq7gprjgp43gpq/gpr4g4Ka54Kav4Ka84KeH4Kab4KeH4KWkJyk7CiAgcmV0dXJuIGRhdGE7Cn0KYXN5bmMgZnVuY3Rpb24gbG9hZEFkbWluT3JkZXJzKCkgewogIHRyeSB7CiAgICBjb25zdCBkYXRhID0gYXdhaXQgYWRtaW5GZXRjaCgnL2FwaS9hZG1pbi9vcmRlcnMnKTsKICAgIGNvbnN0IG9yZGVycyA9IGRhdGEub3JkZXJzOwogICAgJCgnYWRtaW5PcmRlcnMnKS5pbm5lckhUTUwgPSBvcmRlcnMubGVuZ3RoID8gb3JkZXJzLm1hcChvID0+CiAgICAgICc8ZGl2IGNsYXNzPSJvcmRlciI+PGI+JyArIGVzYyhvLm9yZGVySWQpICsgJzwvYj4gwrcgVUlEICcgKyBlc2Moby51aWQpICsgJyDCtyAnICsgZXNjKG8ucGFja2FnZU5hbWUpICsgJyDCtyDgp7MnICsgby5wcmljZSArICc8YnI+JyArCiAgICAgIGVzYyhvLnBheW1lbnRNZXRob2QpICsgJyDCtyBUcnhJRCAnICsgZXNjKG8udHJ4SWQpICsgJyDCtyDgpqrgpr7gpqDgpr/gpq/gprzgp4fgppvgp4fgpqggJyArIGVzYyhvLnNlbmRlck51bWJlciB8fCAnLScpICsgJyDCtyDgpq7gp4vgpqzgpr7gpofgprIgJyArIGVzYyhvLnBob25lKSArICc8YnI+JyArCiAgICAgICfgpoXgpqzgprjgp43gpqXgpr46IDxzcGFuIGNsYXNzPSJzdGF0dXMiPicgKyBlc2Moby5zdGF0dXNUZXh0KSArICc8L3NwYW4+JyArIChvLnByb3ZpZGVyUmVmID8gJyDCtyDgprDgp4fgpqs6ICcgKyBlc2Moby5wcm92aWRlclJlZikgOiAnJykgKwogICAgICAnPGRpdiBjbGFzcz0icm93Ij4nICsKICAgICAgKG8uc3RhdHVzID09PSAncGVuZGluZycKICAgICAgICA/ICc8YnV0dG9uIGNsYXNzPSJnaG9zdCBzbWFsbCIgZGF0YS1hY3Q9InZlcmlmeSIgZGF0YS1pZD0iJyArIG8ub3JkZXJJZCArICciPuCmquCnh+CmruCnh+CmqOCnjeCmnyDgpq/gpr7gpprgpr7gpocg4Ka54Kav4Ka84KeH4Kab4KeHPC9idXR0b24+JyArCiAgICAgICAgICAnPGJ1dHRvbiBjbGFzcz0iZ2hvc3Qgc21hbGwiIGRhdGEtYWN0PSJyZWplY3QiIGRhdGEtaWQ9IicgKyBvLm9yZGVySWQgKyAnIj7gpqzgpr7gpqTgpr/gprIg4KaV4Kaw4KeB4KaoPC9idXR0b24+JyA6ICcnKSArCiAgICAgIChvLnN0YXR1cyA9PT0gJ3ZlcmlmaWVkJwogICAgICAgID8gJzxidXR0b24gY2xhc3M9Imdob3N0IHNtYWxsIiBkYXRhLWFjdD0iZGVsaXZlciIgZGF0YS1pZD0iJyArIG8ub3JkZXJJZCArICciPuCmuOCmv+CmruCngeCmsuCnh+CmtuCmqCDgpqHgp4fgprLgpr/gpq3gpr7gprDgpr8gKOCmn+Cnh+CmuOCnjeCmnyk8L2J1dHRvbj4nICsKICAgICAgICAgICc8YnV0dG9uIGNsYXNzPSJnaG9zdCBzbWFsbCIgZGF0YS1hY3Q9ImRlbGl2ZXItbWFudWFsIiBkYXRhLWlkPSInICsgby5vcmRlcklkICsgJyI+4Kau4KeN4Kav4Ka+4Kao4KeB4Kav4Ka84Ka+4KayIOCmoeCnh+CmsuCmv+CmreCmvuCmsOCmvyDgprngpq/gprzgp4cg4KaX4KeH4Kab4KeHPC9idXR0b24+JyA6ICcnKSArCiAgICAgICc8L2Rpdj48L2Rpdj4nKS5qb2luKCcnKQogICAgICA6ICc8cCBjbGFzcz0iaGludCI+4KaP4KaW4Kao4KeLIOCmleCni+CmqOCniyDgpoXgprDgp43gpqHgpr7gprAg4Kao4KeH4KaH4KWkPC9wPic7CiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcjYWRtaW5PcmRlcnMgW2RhdGEtYWN0XScpLmZvckVhY2goYiA9PiBiLm9uY2xpY2sgPSBhc3luYyAoKSA9PiB7CiAgICAgIGIuZGlzYWJsZWQgPSB0cnVlOwogICAgICB0cnkgewogICAgICAgIGF3YWl0IGFkbWluRmV0Y2goJy9hcGkvYWRtaW4vb3JkZXJzLycgKyBiLmRhdGFzZXQuaWQgKyAnL2FjdGlvbicsCiAgICAgICAgICB7IG1ldGhvZDogJ1BPU1QnLCBib2R5OiBKU09OLnN0cmluZ2lmeSh7IGFjdGlvbjogYi5kYXRhc2V0LmFjdCB9KSB9KTsKICAgICAgICBhd2FpdCBsb2FkQWRtaW5PcmRlcnMoKTsKICAgICAgfSBjYXRjaCAoZSkgeyBhbGVydChlLm1lc3NhZ2UpOyBiLmRpc2FibGVkID0gZmFsc2U7IH0KICAgIH0pOwogIH0gY2F0Y2ggKGUpIHsKICAgICQoJ2FkbWluT3JkZXJzJykuaW5uZXJIVE1MID0gJzxwIGNsYXNzPSJoaW50Ij4nICsgZXNjKGUubWVzc2FnZSkgKyAnPC9wPic7CiAgfQp9CiQoJ2xvYWRPcmRlcnMnKS5vbmNsaWNrID0gbG9hZEFkbWluT3JkZXJzOwo8L3NjcmlwdD4KPC9ib2R5Pgo8L2h0bWw+Cg==','base64').toString('utf8');

if (ADMIN_TOKEN === 'change-me-admin') {
  console.warn('⚠️  ADMIN_TOKEN সেট করা নেই — ডিফল্ট টোকেন ব্যবহার হচ্ছে। লাইভে যাওয়ার আগে অবশ্যই বদলান: ADMIN_TOKEN=আপনার-গোপন-টোকেন node server.js');
}

function loadOrders() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch { return []; }
}
function saveOrders(orders) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(orders, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}
let orders = loadOrders();

const STATUSES = {
  pending: 'পেমেন্ট যাচাই বাকি',
  verified: 'পেমেন্ট যাচাই হয়েছে',
  delivered_simulation: 'ডেলিভারি হয়েছে (সিমুলেশন/টেস্ট)',
  delivered_api: 'ডেলিভারি হয়েছে (API)',
  delivered_manual: 'ডেলিভারি হয়েছে (ম্যানুয়াল)',
  rejected: 'বাতিল/প্রত্যাখ্যাত'
};

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 64 * 1024) reject(new Error('body too large')); else chunks.push(c); });
    req.on('end', () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {}); }
      catch { reject(new Error('invalid json')); }
    });
    req.on('error', reject);
  });
}
function isAdmin(req) {
  const token = req.headers['x-admin-token'] || '';
  const a = Buffer.from(String(token)), b = Buffer.from(ADMIN_TOKEN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function clean(v, max = 60) { return String(v ?? '').trim().slice(0, max); }

async function handleApi(req, res, url) {
  // পাবলিক কনফিগ (দোকানের নাম, প্যাকেজ, পেমেন্ট নম্বর)
  if (req.method === 'GET' && url.pathname === '/api/config') {
    return sendJson(res, 200, {
      shopName: config.shopName,
      paymentNumbers: config.paymentNumbers,
      packages: config.packages,
      deliveryMode: (process.env.DELIVERY_MODE || 'SIMULATION').toUpperCase()
    });
  }

  // নতুন অর্ডার
  if (req.method === 'POST' && url.pathname === '/api/orders') {
    const body = await readBody(req);
    const uid = clean(body.uid, 20);
    const phone = clean(body.phone, 20);
    const senderNumber = clean(body.senderNumber, 20);
    const trxId = clean(body.trxId, 40);
    const paymentMethod = clean(body.paymentMethod, 20);
    const pkg = config.packages.find(p => p.id === body.packageId);

    if (!/^\d{5,}$/.test(uid)) return sendJson(res, 400, { error: 'সঠিক Player UID দিন (শুধু সংখ্যা)।' });
    if (!pkg) return sendJson(res, 400, { error: 'প্যাকেজ বেছে নিন।' });
    if (!Object.prototype.hasOwnProperty.call(config.paymentNumbers, paymentMethod)) {
      return sendJson(res, 400, { error: 'পেমেন্টের মাধ্যম বেছে নিন।' });
    }
    if (!/^[\d+\-\s]{8,}$/.test(phone)) return sendJson(res, 400, { error: 'সঠিক মোবাইল নম্বর দিন।' });
    if (!trxId) return sendJson(res, 400, { error: 'পেমেন্টের TrxID দিন।' });
    if (orders.some(o => o.trxId.toLowerCase() === trxId.toLowerCase() && o.status !== 'rejected')) {
      return sendJson(res, 409, { error: 'এই TrxID দিয়ে আগেই একটি অর্ডার করা হয়েছে।' });
    }

    const order = {
      orderId: 'ORD-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
      uid, phone, senderNumber, trxId, paymentMethod,
      packageId: pkg.id, packageName: pkg.name, price: pkg.price,
      status: 'pending', statusText: STATUSES.pending,
      providerRef: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    };
    orders.unshift(order); saveOrders(orders);
    return sendJson(res, 201, { order });
  }

  // অর্ডারের অবস্থা দেখা (অর্ডার নম্বর + মোবাইল নম্বর মিলতে হবে)
  const statusMatch = url.pathname.match(/^\/api\/orders\/([\w-]+)$/);
  if (req.method === 'GET' && statusMatch) {
    const phone = clean(url.searchParams.get('phone'), 20);
    const order = orders.find(o => o.orderId === statusMatch[1] && o.phone === phone);
    if (!order) return sendJson(res, 404, { error: 'অর্ডার পাওয়া যায়নি — নম্বর দুটি মিলিয়ে দেখুন।' });
    return sendJson(res, 200, { order });
  }

  // ===== অ্যাডমিন =====
  if (url.pathname.startsWith('/api/admin/')) {
    if (!isAdmin(req)) return sendJson(res, 401, { error: 'অ্যাডমিন টোকেন ভুল।' });

    if (req.method === 'GET' && url.pathname === '/api/admin/orders') {
      return sendJson(res, 200, { orders });
    }

    const actionMatch = url.pathname.match(/^\/api\/admin\/orders\/([\w-]+)\/action$/);
    if (req.method === 'POST' && actionMatch) {
      const order = orders.find(o => o.orderId === actionMatch[1]);
      if (!order) return sendJson(res, 404, { error: 'অর্ডার পাওয়া যায়নি।' });
      const { action } = await readBody(req);

      if (action === 'verify') {
        if (order.status !== 'pending') return sendJson(res, 409, { error: 'এই অর্ডার ইতিমধ্যে প্রসেস করা হয়েছে।' });
        order.status = 'verified';
      } else if (action === 'reject') {
        order.status = 'rejected';
      } else if (action === 'deliver') {
        // সিমুলেশন (বা বৈধ রিসেলার API) ডেলিভারি — পেমেন্ট যাচাই ছাড়া চলবে না
        if (order.status !== 'verified') return sendJson(res, 409, { error: 'আগে পেমেন্ট যাচাই করুন।' });
        try {
          const result = await deliverDiamonds(order);
          order.providerRef = result.providerRef;
          order.status = result.mode === 'API' ? 'delivered_api' : 'delivered_simulation';
        } catch (err) {
          return sendJson(res, 502, { error: 'ডেলিভারি ব্যর্থ: ' + err.message });
        }
      } else if (action === 'deliver-manual') {
        // অ্যাপের বাইরে নিজে টপ-আপ করে তারপর এখানে ডেলিভারি হিসেবে চিহ্নিত করা
        if (order.status !== 'verified') return sendJson(res, 409, { error: 'আগে পেমেন্ট যাচাই করুন।' });
        order.status = 'delivered_manual';
        order.providerRef = 'MANUAL-' + Date.now();
      } else {
        return sendJson(res, 400, { error: 'অজানা অ্যাকশন।' });
      }

      order.statusText = STATUSES[order.status];
      order.updatedAt = new Date().toISOString();
      saveOrders(orders);
      return sendJson(res, 200, { order });
    }
  }

  return sendJson(res, 404, { error: 'পাওয়া যায়নি।' });
}

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(INDEX_HTML);
  } catch (err) {
    console.error(err);
    sendJson(res, 500, { error: 'সার্ভারে সমস্যা হয়েছে।' });
  }
});

server.listen(PORT, () => {
  console.log(`✅ ${config.shopName} চলছে: http://localhost:${PORT}`);
  console.log(`   ডেলিভারি মোড: ${(process.env.DELIVERY_MODE || 'SIMULATION').toUpperCase()}`);
});
