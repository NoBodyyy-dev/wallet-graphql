-- CreateIndex
CREATE INDEX "transactions_account_from_created_at_id_idx" ON "transactions"("account_from", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "transactions_account_to_created_at_id_idx" ON "transactions"("account_to", "created_at" DESC, "id" DESC);
