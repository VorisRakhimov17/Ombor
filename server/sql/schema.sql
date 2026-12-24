-- Ombor marketplace sxemasi (PostgreSQL)

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  role          TEXT NOT NULL CHECK (role IN ('buyer','supplier','admin')),
  name          TEXT NOT NULL,
  phone         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Har bir ta'minotchining bitta do'koni bor
CREATE TABLE IF NOT EXISTS stores (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  phone       TEXT NOT NULL DEFAULT '',
  address     TEXT NOT NULL DEFAULT '',
  low_stock   INT  NOT NULL DEFAULT 5,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id   SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  sort INT  NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id          SERIAL PRIMARY KEY,
  store_id    INT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  category_id INT REFERENCES categories(id) ON DELETE SET NULL,
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  brand       TEXT NOT NULL DEFAULT '',
  season      TEXT NOT NULL DEFAULT 'all' CHECK (season IN ('qish','bahor','yoz','kuz','all')),
  price       NUMERIC(14,2) NOT NULL CHECK (price >= 0),
  old_price   NUMERIC(14,2),
  cost_price  NUMERIC(14,2),
  images      TEXT[] NOT NULL DEFAULT '{}',
  status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','draft','archived')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS products_store_idx ON products(store_id);
CREATE INDEX IF NOT EXISTS products_cat_idx ON products(category_id);

-- Variant = o'lcham + rang; qoldiq shu yerda saqlanadi
CREATE TABLE IF NOT EXISTS variants (
  id         SERIAL PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size       TEXT NOT NULL DEFAULT '',
  color      TEXT NOT NULL DEFAULT '',
  sku        TEXT NOT NULL DEFAULT '',
  stock      INT  NOT NULL DEFAULT 0 CHECK (stock >= 0),
  UNIQUE (product_id, size, color)
);

CREATE TABLE IF NOT EXISTS orders (
  id         SERIAL PRIMARY KEY,
  buyer_id   INT REFERENCES users(id) ON DELETE SET NULL,
  store_id   INT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  status     TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','confirmed','shipped','delivered','cancelled')),
  total      NUMERIC(14,2) NOT NULL DEFAULT 0,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL,
  address    TEXT NOT NULL DEFAULT '',
  note       TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_store_idx ON orders(store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_buyer_idx ON orders(buyer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id         SERIAL PRIMARY KEY,
  order_id   INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INT REFERENCES products(id) ON DELETE SET NULL,
  variant_id INT REFERENCES variants(id) ON DELETE SET NULL,
  title      TEXT NOT NULL,
  size       TEXT NOT NULL DEFAULT '',
  color      TEXT NOT NULL DEFAULT '',
  image      TEXT,
  price      NUMERIC(14,2) NOT NULL,
  qty        INT NOT NULL CHECK (qty > 0)
);

-- Ombor harakatlari: in = kirim, sale = sotuv, return = qaytish, adjust = tuzatish
CREATE TABLE IF NOT EXISTS stock_movements (
  id         SERIAL PRIMARY KEY,
  store_id   INT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  variant_id INT REFERENCES variants(id) ON DELETE SET NULL,
  product_id INT REFERENCES products(id) ON DELETE SET NULL,
  type       TEXT NOT NULL CHECK (type IN ('in','sale','return','adjust')),
  channel    TEXT NOT NULL DEFAULT 'manual' CHECK (channel IN ('online','offline','manual')),
  qty        INT NOT NULL,           -- ishorali: + omborga kirdi, − chiqdi
  price      NUMERIC(14,2),
  order_id   INT REFERENCES orders(id) ON DELETE SET NULL,
  note       TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS moves_store_idx ON stock_movements(store_id, created_at DESC);

CREATE TABLE IF NOT EXISTS favorites (
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);

-- Xodimlar: telefon o'rniga login bilan kirish va boshqa egasining omboriga biriktirish
ALTER TABLE users ADD COLUMN IF NOT EXISTS username TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS users_username_key ON users (lower(username));
ALTER TABLE users ADD COLUMN IF NOT EXISTS staff_store_id INT REFERENCES stores(id) ON DELETE SET NULL;
ALTER TABLE users ALTER COLUMN phone DROP NOT NULL;

-- Bajarilgan ombor amallari kaliti: aloqa uzilib qayta yuborilgan kirim/sotuv ikki marta yozilmasin
CREATE TABLE IF NOT EXISTS stock_ops (
  store_id   INT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  op_id      TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (store_id, op_id)
);
