CREATE TABLE order_intents (
  id uuid PRIMARY KEY,
  requested_at timestamptz NOT NULL DEFAULT now(),
  pickup_delay_minutes smallint CHECK (pickup_delay_minutes IN (15,30,45,60,90)),
  items jsonb NOT NULL CHECK (jsonb_typeof(items)='array' AND jsonb_array_length(items) BETWEEN 1 AND 100),
  confirmed_at timestamptz,
  ready_at timestamptz,
  arrived_at timestamptz,
  handed_over_at timestamptz,
  left_at timestamptz,
  cancelled_at timestamptz,
  CHECK (ready_at IS NULL OR confirmed_at IS NOT NULL),
  CHECK (arrived_at IS NULL OR confirmed_at IS NOT NULL),
  CHECK (handed_over_at IS NULL OR confirmed_at IS NOT NULL),
  CHECK (left_at IS NULL OR (arrived_at IS NOT NULL AND left_at >= arrived_at))
);
CREATE INDEX order_intents_recent_idx ON order_intents(requested_at DESC);
ALTER TABLE customer_visits ADD COLUMN order_intent_id uuid UNIQUE REFERENCES order_intents(id);
ALTER TABLE customer_visits ADD COLUMN items jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(items)='array' AND jsonb_array_length(items)<=100);
CREATE VIEW customer_products_daily AS
SELECT (v.served_at AT TIME ZONE 'Europe/Lisbon')::date AS local_date,
       line->>'productId' AS product_id, line->>'variantId' AS variant_id,
       sum((line->>'quantity')::integer)::bigint AS units
FROM customer_visits v CROSS JOIN LATERAL jsonb_array_elements(v.items) AS line
WHERE v.voided_at IS NULL GROUP BY 1,2,3;
CREATE VIEW order_timing_daily AS
SELECT (requested_at AT TIME ZONE 'Europe/Lisbon')::date AS local_date,
       count(*) AS intents, count(confirmed_at) AS confirmed,
       count(handed_over_at) AS handed_over,
       count(left_at) AS completed_visits,
       avg(extract(epoch FROM (ready_at-confirmed_at))/60) FILTER (WHERE ready_at IS NOT NULL) AS preparation_minutes,
       avg(extract(epoch FROM (handed_over_at-arrived_at))/60) FILTER (WHERE handed_over_at>=arrived_at) AS wait_minutes,
       avg(extract(epoch FROM (left_at-arrived_at))/60) FILTER (WHERE left_at IS NOT NULL) AS stay_minutes
FROM order_intents WHERE cancelled_at IS NULL GROUP BY 1;
