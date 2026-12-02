-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_StoreSettings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "storeName" TEXT NOT NULL DEFAULT 'Mi Pizzería',
    "tagline" TEXT,
    "phone" TEXT,
    "whatsapp" TEXT,
    "email" TEXT,
    "address" TEXT,
    "openingHours" TEXT,
    "announcement" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "locale" TEXT NOT NULL DEFAULT 'es-US',
    "timeZone" TEXT NOT NULL DEFAULT 'UTC',
    "isOpen" BOOLEAN NOT NULL DEFAULT true,
    "crustSelectionEnabled" BOOLEAN NOT NULL DEFAULT false,
    "deliveryEnabled" BOOLEAN NOT NULL DEFAULT true,
    "pickupEnabled" BOOLEAN NOT NULL DEFAULT true,
    "deliveryFee" INTEGER NOT NULL DEFAULT 0,
    "freeDeliveryThreshold" INTEGER,
    "minOrderAmount" INTEGER NOT NULL DEFAULT 0,
    "estimatedDeliveryMinutes" INTEGER NOT NULL DEFAULT 40,
    "estimatedPickupMinutes" INTEGER NOT NULL DEFAULT 20,
    "acceptCash" BOOLEAN NOT NULL DEFAULT true,
    "acceptCard" BOOLEAN NOT NULL DEFAULT true,
    "acceptTransfer" BOOLEAN NOT NULL DEFAULT false,
    "transferDetails" TEXT,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_StoreSettings" ("acceptCard", "acceptCash", "acceptTransfer", "address", "announcement", "currency", "deliveryEnabled", "deliveryFee", "email", "estimatedDeliveryMinutes", "estimatedPickupMinutes", "freeDeliveryThreshold", "id", "isOpen", "locale", "minOrderAmount", "openingHours", "phone", "pickupEnabled", "storeName", "tagline", "timeZone", "transferDetails", "updatedAt", "whatsapp") SELECT "acceptCard", "acceptCash", "acceptTransfer", "address", "announcement", "currency", "deliveryEnabled", "deliveryFee", "email", "estimatedDeliveryMinutes", "estimatedPickupMinutes", "freeDeliveryThreshold", "id", "isOpen", "locale", "minOrderAmount", "openingHours", "phone", "pickupEnabled", "storeName", "tagline", "timeZone", "transferDetails", "updatedAt", "whatsapp" FROM "StoreSettings";
DROP TABLE "StoreSettings";
ALTER TABLE "new_StoreSettings" RENAME TO "StoreSettings";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
