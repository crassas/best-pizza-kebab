CREATE TABLE customer_visits (
  id uuid PRIMARY KEY,
  served_at timestamptz NOT NULL DEFAULT now(),
  channel text NOT NULL CHECK (channel IN ('counter', 'whatsapp', 'phone', 'delivery', 'other')),
  source text NOT NULL CHECK (source IN ('google', 'website', 'instagram', 'whatsapp', 'referral', 'walk_by', 'unknown')),
  people smallint CHECK (people BETWEEN 1 AND 100),
  amount_cents integer CHECK (amount_cents BETWEEN 0 AND 10000000),
  voided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (channel <> 'delivery' OR people IS NULL)
);
CREATE INDEX customer_visits_served_at_idx ON customer_visits(served_at) WHERE voided_at IS NULL;
CREATE VIEW customer_visits_daily AS
SELECT (served_at AT TIME ZONE 'Europe/Lisbon')::date AS local_date,
       channel, source, count(*)::integer AS paid_orders,
       coalesce(sum(people),0)::integer AS people_reported,
       count(people)::integer AS orders_with_people_count,
       sum(amount_cents)::bigint AS recorded_revenue_cents,
       count(amount_cents)::integer AS orders_with_amount
FROM customer_visits WHERE voided_at IS NULL
GROUP BY 1,2,3;
