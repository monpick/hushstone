/* ============================================================
   HUSHSTONE — config/monetization.js
   One place for every number that leaves the app: AdMob ids,
   store product ids and the reward rules.

   The ids below are Google's official AdMob *test* ids. They
   always serve a sample ad and never earn or cost anything.
   When the real AdMob account is ready, replace ONLY the values
   in `admob.android` / `admob.ios` and set `testing: false`.
   Nothing else in the app refers to an id directly.
   ============================================================ */
window.HUSH_MONEY = {
  version: 1,

  /* ---- Google AdMob ---- */
  admob: {
    testing: true,
    appId: {
      android: 'ca-app-pub-3940256099942544~3347511713',
      ios: 'ca-app-pub-3940256099942544~1458002511'
    },
    banner: {
      android: 'ca-app-pub-3940256099942544/6300978111',
      ios: 'ca-app-pub-3940256099942544/2934735716'
    },
    rewarded: {
      android: 'ca-app-pub-3940256099942544/5224354917',
      ios: 'ca-app-pub-3940256099942544/1712485313'
    },
    /* the banner only ever appears on the plaza and the history screen,
       never while 돌멍 모드 is open */
    bannerScreens: ['plaza', 'history']
  },

  /* ---- in-app purchases (StoreKit / Play Billing) ---- */
  store: {
    /* non-consumables: buy once, owned on the account forever */
    products: [
      { id: 'com.monpick.hushstone.soundpack', kind: 'sounds', type: 'non-consumable' },
      { id: 'com.monpick.hushstone.stonepack', kind: 'stones', type: 'non-consumable' },
      { id: 'com.monpick.hushstone.pass', kind: 'pass', type: 'non-consumable' }
    ],
    /* displayed in the shop; the store shows the real localized
       price at checkout, this is only the label before that */
    price: {
      sounds: { ko: '₩1,900', en: '$1.99', ja: '¥300', zh: '¥12' },
      stones: { ko: '₩1,900', en: '$1.99', ja: '¥300', zh: '¥12' },
      pass: { ko: '₩4,900', en: '$4.99', ja: '¥800', zh: '¥30' }
    }
  },

  /* ---- rewarded ad rewards ---- */
  reward: {
    /* one special stone for one placement, per UTC day (the same
       day key the server's one-stone-a-day rule uses) */
    stoneUsesPerDay: 1,
    /* premium nature sounds open for 24 hours */
    soundHours: 24
  }
};
