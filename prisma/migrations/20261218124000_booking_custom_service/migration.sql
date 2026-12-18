ALTER TABLE "Booking"
ADD COLUMN "serviceName" TEXT NOT NULL DEFAULT '';

UPDATE "Booking"
SET "serviceName" = CASE "serviceType"
    WHEN 'RENTAL' THEN 'Sewa Mobil'
    WHEN 'TRAVEL' THEN 'Travel'
    WHEN 'TOUR' THEN 'Tour'
END;

ALTER TABLE "Booking"
ALTER COLUMN "serviceName" DROP DEFAULT;

CREATE INDEX "Booking_serviceName_idx" ON "Booking"("serviceName");
