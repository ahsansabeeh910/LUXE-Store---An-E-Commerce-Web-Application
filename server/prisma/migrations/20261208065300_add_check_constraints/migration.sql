-- Database-level domain invariants (PostgreSQL CHECK constraints)
ALTER TABLE "Inventory"
  ADD CONSTRAINT "inventory_quantity_non_negative" CHECK ("quantity" >= 0),
  ADD CONSTRAINT "inventory_reserved_non_negative" CHECK ("reserved" >= 0),
  ADD CONSTRAINT "inventory_reserved_lte_quantity" CHECK ("reserved" <= "quantity");

ALTER TABLE "CartItem"
  ADD CONSTRAINT "cart_item_quantity_positive" CHECK ("quantity" > 0);

ALTER TABLE "OrderItem"
  ADD CONSTRAINT "order_item_quantity_positive" CHECK ("quantity" > 0),
  ADD CONSTRAINT "order_item_unit_price_non_negative" CHECK ("unitPrice" >= 0),
  ADD CONSTRAINT "order_item_line_total_non_negative" CHECK ("lineTotal" >= 0);

ALTER TABLE "Product"
  ADD CONSTRAINT "product_price_non_negative" CHECK ("price" >= 0);

ALTER TABLE "Order"
  ADD CONSTRAINT "order_totals_non_negative" CHECK (
    "subtotal" >= 0 AND "discountAmount" >= 0 AND "taxAmount" >= 0 AND "shippingAmount" >= 0 AND "totalAmount" >= 0
  );

ALTER TABLE "Review"
  ADD CONSTRAINT "review_rating_range" CHECK ("rating" >= 1 AND "rating" <= 5);
