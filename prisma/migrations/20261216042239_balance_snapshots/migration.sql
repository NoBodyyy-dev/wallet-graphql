-- CreateTable
CREATE TABLE "balance_snapshots" (
    "id" SERIAL NOT NULL,
    "account_id" INTEGER NOT NULL,
    "last_transaction_id" INTEGER NOT NULL,
    "balance" DECIMAL(12,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "balance_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "balance_snapshots_account_id_last_transaction_id_key" ON "balance_snapshots"("account_id", "last_transaction_id");

-- AddForeignKey
ALTER TABLE "balance_snapshots" ADD CONSTRAINT "balance_snapshots_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "balance_snapshots" ADD CONSTRAINT "balance_snapshots_last_transaction_id_fkey" FOREIGN KEY ("last_transaction_id") REFERENCES "transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "balance_snapshots" ADD CONSTRAINT "balance_snapshots_balance_check" CHECK ("balance" >= 0);