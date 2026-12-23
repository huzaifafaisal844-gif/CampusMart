# EXPLAIN ANALYZE: after

Rows: 100000 products, 100000 orders

| Query | Median exec time (5 runs) | Top plan nodes |
|---|---|---|
| Q1 catalogue, newest first (page 1) | 0.05 ms | Index Scan using products_published_new_idx on products; Index Scan using vendors_pkey on vendors |
| Q2 title search ILIKE '%calculus%' | 0.61 ms | Index Scan using products_published_new_idx on products; Index Scan using vendors_pkey on vendors |
| Q2b rare-term search ILIKE '%tanenbaum%' | 3.80 ms | Index Scan using products_published_new_idx on products; Index Scan using vendors_pkey on vendors |
| Q3 buyer order history (FK index already present, for contrast) | 0.30 ms | Bitmap Heap Scan on orders; Bitmap Index Scan on orders_buyer_idx |
| Q4 catalogue by price, deep page via OFFSET 20000 | 22.94 ms | Index Scan using products_published_price_idx on products; Index Scan using vendors_pkey on vendors |
| Q5 catalogue by price, same deep page via keyset | 0.07 ms | Index Scan using products_published_price_idx on products; Index Scan using vendors_pkey on vendors |

## Q1 catalogue, newest first (page 1)

```sql
    select p.id, p.title, p.price_cents from products p join vendors v on v.id = p.vendor_id
    where p.status = 'published' and v.status = 'approved' order by p.created_at desc, p.id desc limit 25
```

```
Limit  (cost=0.57..5.56 rows=25 width=48) (actual time=0.006..0.035 rows=25 loops=1)
  Buffers: shared hit=75
  ->  Nested Loop  (cost=0.57..15743.08 rows=78857 width=48) (actual time=0.006..0.033 rows=25 loops=1)
        Buffers: shared hit=75
        ->  Index Scan using products_published_new_idx on products p  (cost=0.42..13520.37 rows=89610 width=52) (actual time=0.003..0.010 rows=29 loops=1)
              Buffers: shared hit=31
        ->  Memoize  (cost=0.15..0.17 rows=1 width=4) (actual time=0.001..0.001 rows=1 loops=29)
              Cache Key: p.vendor_id
              Cache Mode: logical
              Hits: 7  Misses: 22  Evictions: 0  Overflows: 0  Memory Usage: 3kB
              Buffers: shared hit=44
              ->  Index Scan using vendors_pkey on vendors v  (cost=0.14..0.16 rows=1 width=4) (actual time=0.000..0.000 rows=1 loops=22)
                    Index Cond: (id = p.vendor_id)
                    Filter: (status = 'approved'::vendor_status)
                    Rows Removed by Filter: 0
                    Buffers: shared hit=44
Planning:
  Buffers: shared hit=4
Planning Time: 0.086 ms
Execution Time: 0.045 ms
```

## Q2 title search ILIKE '%calculus%'

```sql
    select p.id, p.title from products p join vendors v on v.id = p.vendor_id
    where p.status = 'published' and v.status = 'approved' and p.title ilike $1 order by p.created_at desc, p.id desc limit 25
```

```
Limit  (cost=0.57..98.28 rows=25 width=44) (actual time=0.024..0.555 rows=25 loops=1)
  Buffers: shared hit=646
  ->  Nested Loop  (cost=0.57..13852.24 rows=3544 width=44) (actual time=0.023..0.553 rows=25 loops=1)
        Buffers: shared hit=646
        ->  Index Scan using products_published_new_idx on products p  (cost=0.42..13744.39 rows=4027 width=48) (actual time=0.020..0.525 rows=25 loops=1)
              Filter: (title ~~* '%calculus%'::text)
              Rows Removed by Filter: 580
              Buffers: shared hit=608
        ->  Memoize  (cost=0.15..0.17 rows=1 width=4) (actual time=0.001..0.001 rows=1 loops=25)
              Cache Key: p.vendor_id
              Cache Mode: logical
              Hits: 6  Misses: 19  Evictions: 0  Overflows: 0  Memory Usage: 2kB
              Buffers: shared hit=38
              ->  Index Scan using vendors_pkey on vendors v  (cost=0.14..0.16 rows=1 width=4) (actual time=0.001..0.001 rows=1 loops=19)
                    Index Cond: (id = p.vendor_id)
                    Filter: (status = 'approved'::vendor_status)
                    Buffers: shared hit=38
Planning:
  Buffers: shared hit=5
Planning Time: 0.210 ms
Execution Time: 0.568 ms
```

## Q2b rare-term search ILIKE '%tanenbaum%'

```sql
    select p.id, p.title from products p join vendors v on v.id = p.vendor_id
    where p.status = 'published' and v.status = 'approved' and p.title ilike $1 order by p.created_at desc, p.id desc limit 25
```

```
Limit  (cost=0.57..351.39 rows=25 width=44) (actual time=0.254..3.258 rows=25 loops=1)
  Buffers: shared hit=3791
  ->  Nested Loop  (cost=0.57..13780.82 rows=982 width=44) (actual time=0.254..3.255 rows=25 loops=1)
        Buffers: shared hit=3791
        ->  Index Scan using products_published_new_idx on products p  (cost=0.42..13744.39 rows=1116 width=48) (actual time=0.128..3.214 rows=28 loops=1)
              Filter: (title ~~* '%tanenbaum%'::text)
              Rows Removed by Filter: 3700
              Buffers: shared hit=3743
        ->  Memoize  (cost=0.15..0.18 rows=1 width=4) (actual time=0.001..0.001 rows=1 loops=28)
              Cache Key: p.vendor_id
              Cache Mode: logical
              Hits: 4  Misses: 24  Evictions: 0  Overflows: 0  Memory Usage: 3kB
              Buffers: shared hit=48
              ->  Index Scan using vendors_pkey on vendors v  (cost=0.14..0.17 rows=1 width=4) (actual time=0.001..0.001 rows=1 loops=24)
                    Index Cond: (id = p.vendor_id)
                    Filter: (status = 'approved'::vendor_status)
                    Rows Removed by Filter: 0
                    Buffers: shared hit=48
Planning:
  Buffers: shared hit=5
Planning Time: 0.242 ms
Execution Time: 3.277 ms
```

## Q3 buyer order history (FK index already present, for contrast)

```sql
    select o.id, o.status, o.total_cents from orders o where o.buyer_id = $1 order by o.created_at desc, o.id desc limit 100
```

```
Limit  (cost=464.37..464.62 rows=100 width=20) (actual time=0.267..0.280 rows=100 loops=1)
  Buffers: shared hit=168
  ->  Sort  (cost=464.37..464.92 rows=221 width=20) (actual time=0.266..0.271 rows=100 loops=1)
        Sort Key: created_at DESC, id DESC
        Sort Method: quicksort  Memory: 38kB
        Buffers: shared hit=168
        ->  Bitmap Heap Scan on orders o  (cost=6.01..455.92 rows=221 width=20) (actual time=0.035..0.225 rows=195 loops=1)
              Recheck Cond: (buyer_id = 300)
              Heap Blocks: exact=166
              Buffers: shared hit=168
              ->  Bitmap Index Scan on orders_buyer_idx  (cost=0.00..5.95 rows=221 width=0) (actual time=0.017..0.017 rows=195 loops=1)
                    Index Cond: (buyer_id = 300)
                    Buffers: shared hit=2
Planning Time: 0.073 ms
Execution Time: 0.305 ms
```

## Q4 catalogue by price, deep page via OFFSET 20000

```sql
    select p.id, p.price_cents from products p join vendors v on v.id = p.vendor_id
    where p.status = 'published' and v.status = 'approved' order by p.price_cents asc, p.id asc offset 20000 limit 25
```

```
Limit  (cost=3890.69..3895.56 rows=25 width=8) (actual time=21.931..21.966 rows=25 loops=1)
  Buffers: shared hit=22762
  ->  Nested Loop  (cost=0.44..15339.12 rows=78857 width=8) (actual time=0.013..21.383 rows=20025 loops=1)
        Buffers: shared hit=22762
        ->  Index Scan using products_published_price_idx on products p  (cost=0.29..13116.41 rows=89610 width=12) (actual time=0.007..12.136 rows=22714 loops=1)
              Buffers: shared hit=22662
        ->  Memoize  (cost=0.15..0.17 rows=1 width=4) (actual time=0.000..0.000 rows=1 loops=22714)
              Cache Key: p.vendor_id
              Cache Mode: logical
              Hits: 22664  Misses: 50  Evictions: 0  Overflows: 0  Memory Usage: 5kB
              Buffers: shared hit=100
              ->  Index Scan using vendors_pkey on vendors v  (cost=0.14..0.16 rows=1 width=4) (actual time=0.001..0.001 rows=1 loops=50)
                    Index Cond: (id = p.vendor_id)
                    Filter: (status = 'approved'::vendor_status)
                    Rows Removed by Filter: 0
                    Buffers: shared hit=100
Planning:
  Buffers: shared hit=4
Planning Time: 0.241 ms
Execution Time: 21.996 ms
```

## Q5 catalogue by price, same deep page via keyset

```sql
    select p.id, p.price_cents from products p join vendors v on v.id = p.vendor_id
    where p.status = 'published' and v.status = 'approved' and (p.price_cents, p.id) > ($1, $2) order by p.price_cents asc, p.id asc limit 25
```

```
Limit  (cost=0.44..6.55 rows=25 width=8) (actual time=0.010..0.060 rows=25 loops=1)
  Buffers: shared hit=76
  ->  Nested Loop  (cost=0.44..14343.31 rows=58681 width=8) (actual time=0.010..0.058 rows=25 loops=1)
        Buffers: shared hit=76
        ->  Index Scan using products_published_price_idx on products p  (cost=0.29..12687.21 rows=66683 width=12) (actual time=0.004..0.029 rows=27 loops=1)
              Index Cond: (ROW(price_cents, id) > ROW(87200, 66519))
              Buffers: shared hit=30
        ->  Memoize  (cost=0.15..0.17 rows=1 width=4) (actual time=0.001..0.001 rows=1 loops=27)
              Cache Key: p.vendor_id
              Cache Mode: logical
              Hits: 4  Misses: 23  Evictions: 0  Overflows: 0  Memory Usage: 3kB
              Buffers: shared hit=46
              ->  Index Scan using vendors_pkey on vendors v  (cost=0.14..0.16 rows=1 width=4) (actual time=0.001..0.001 rows=1 loops=23)
                    Index Cond: (id = p.vendor_id)
                    Filter: (status = 'approved'::vendor_status)
                    Rows Removed by Filter: 0
                    Buffers: shared hit=46
Planning:
  Buffers: shared hit=4
Planning Time: 0.136 ms
Execution Time: 0.074 ms
```
