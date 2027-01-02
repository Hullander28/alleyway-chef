// Crucible Works monetization & IAP config for Alleyway Chef
window.CRUCIBLE_MONETIZATION_CONFIG = {
  ADMOB_APP_ID: "ca-app-pub-9080659165255670~6976054880",
  INTERSTITIAL_AD_UNIT_ID: "ca-app-pub-9080659165255670/6780100416",
  PRODUCT_ID: "com.crucibleworks.alleywaychef.remove_ads",
  LEGACY_PRODUCT_IDS: ["remove_ads"],
  PRICE_LABEL: "$6.99",
  COOLDOWN_SECONDS: 105,
  SKIP_FIRST_UNITS: 1,
  MOUNT_SELECTORS: [],
  STORE_PRODUCTS: [
    {
      id: "com.crucibleworks.alleywaychef.remove_ads",
      type: "non_consumable",
      category: "bundles",
      name: "Remove Ads",
      shortDesc: "Permanently removes all interstitial ads between shifts.",
      fallbackPrice: "$6.99"
    },
    {
      id: "com.crucibleworks.alleywaychef.unlock_kitchens",
      type: "non_consumable",
      category: "bundles",
      name: "Unlock All Kitchens",
      shortDesc: "Instantly unlock all 7 street food alleys on the Tour Map.",
      fallbackPrice: "$2.99"
    },
    {
      id: "com.crucibleworks.alleywaychef.coins_small",
      type: "consumable",
      category: "coins",
      name: "Small Tip Jar",
      shortDesc: "+$500 cash for kitchen upgrades & menu unlocks.",
      fallbackPrice: "$0.99",
      coins: 500
    },
    {
      id: "com.crucibleworks.alleywaychef.coins_medium",
      type: "consumable",
      category: "coins",
      name: "Medium Tip Stack",
      shortDesc: "+$1,250 cash for upgrades (+25% bonus value).",
      fallbackPrice: "$1.99",
      coins: 1250,
      badge: "+25% BONUS"
    },
    {
      id: "com.crucibleworks.alleywaychef.coins_large",
      type: "consumable",
      category: "coins",
      name: "Chef's Tip Vault",
      shortDesc: "+$4,000 cash for upgrades (Best Value · +60% bonus).",
      fallbackPrice: "$4.99",
      coins: 4000,
      badge: "BEST VALUE"
    },
    {
      id: "com.crucibleworks.alleywaychef.skin_chef_gold",
      type: "non_consumable",
      category: "skins",
      name: "Golden Toque Chef",
      shortDesc: "Gold-trimmed chef toque, midnight jacket & golden combo aura.",
      fallbackPrice: "$1.99",
      skinId: "gold"
    },
    {
      id: "com.crucibleworks.alleywaychef.skin_chef_neon",
      type: "non_consumable",
      category: "skins",
      name: "Neon Street Chef",
      shortDesc: "Cyber visor cap, neon-trim apron & electric combo sparks.",
      fallbackPrice: "$1.99",
      skinId: "neon"
    },
    {
      id: "com.crucibleworks.alleywaychef.skin_chef_sushi",
      type: "non_consumable",
      category: "skins",
      name: "Tokyo Master Chef",
      shortDesc: "Traditional hachimaki headband, indigo happi coat & ember glow.",
      fallbackPrice: "$1.99",
      skinId: "sushi"
    },
    {
      id: "com.crucibleworks.alleywaychef.theme_cart_neon",
      type: "non_consumable",
      category: "themes",
      name: "Neon Cyberpunk Cart",
      shortDesc: "Obsidian steel counter with glowing cyan & magenta neon rails.",
      fallbackPrice: "$1.99",
      themeId: "neon"
    },
    {
      id: "com.crucibleworks.alleywaychef.theme_cart_gold",
      type: "non_consumable",
      category: "themes",
      name: "Royal Gold Cart",
      shortDesc: "Brushed brass counter, crimson velvet trim & marquee bulbs.",
      fallbackPrice: "$1.99",
      themeId: "gold"
    },
    {
      id: "com.crucibleworks.alleywaychef.theme_cart_sakura",
      type: "non_consumable",
      category: "themes",
      name: "Sakura Lantern Cart",
      shortDesc: "Warm cedar counter, blossom tiles & drifting sakura petals.",
      fallbackPrice: "$1.99",
      themeId: "sakura"
    }
  ]
};
