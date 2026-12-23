# EXPLAIN ANALYZE: before

Rows: 100000 products, 100000 orders

| Query | Median exec time (5 runs) | Top plan nodes |
|---|---|---|
| Q1 catalogue, newest first (page 1) | 21.08 ms | Seq Scan on products; Seq Scan on vendors |
| Q2 title search ILIKE '%calculus%' | 47.49 ms | Seq Scan on products; Seq Scan on vendors |
| Q2b rare-term search ILIKE '%tanenbaum%' | 47.63 ms | Seq Scan on products; Index Scan using vendors_pkey on vendors |
| Q3 buyer order history (FK index already present, for contrast) | 0.16 ms | Bitmap Heap Scan on orders; Bitmap Index Scan on orders_buyer_idx |
| Q4 catalogue by price, deep page via OFFSET 20000 | 42.58 ms | Seq Scan on products; Seq Scan on vendors |
| Q5 catalogue by price, same deep page via keyset | 15.87 ms | Seq Scan on products; Seq Scan on vendors |

## Q1 catalogue, newest first (page 1)

```sql
    select p.id, p.title, p.price_cents from products p join vendors v on v.id = p.vendor_id
    where p.status = 'published' and v.status = 'approved' order by p.created_at desc, p.id desc limit 25
```

```
Limit  (cost=5894.85..5897.73 rows=25 width=48) (actual time=19.518..22.053 rows=25 loops=1)
  Buffers: shared hit=2790
  ->  Gather Merge  (cost=5894.85..11237.64 rows=46459 width=48) (actual time=19.515..22.048 rows=25 loops=1)
        Workers Planned: 1
        Workers Launched: 1
        Buffers: shared hit=2790
        ->  Sort  (cost=4894.84..5010.99 rows=46459 width=48) (actual time=14.840..14.845 rows=22 loops=2)
              Sort Key: p.created_at DESC, p.id DESC
              Sort Method: top-N heapsort  Memory: 28kB
              Buffers: shared hit=2790
              Worker 0:  Sort Method: top-N heapsort  Memory: 29kB
              ->  Hash Join  (cost=3.17..3583.80 rows=46459 width=48) (actual time=0.066..10.562 rows=39543 loops=2)
                    Hash Cond: (p.vendor_id = v.id)
                    Buffers: shared hit=2746
                    ->  Parallel Seq Scan on products p  (cost=0.00..3430.29 rows=52794 width=52) (actual time=0.008..5.894 rows=44926 loops=2)
                          Filter: (status = 'published'::product_status)
                          Rows Removed by Filter: 5074
                          Buffers: shared hit=2695
                    ->  Hash  (cost=2.62..2.62 rows=44 width=4) (actual time=0.022..0.023 rows=44 loops=2)
                          Buckets: 1024  Batches: 1  Memory Usage: 10kB
                          Buffers: shared hit=4
                          ->  Seq Scan on vendors v  (cost=0.00..2.62 rows=44 width=4) (actual time=0.007..0.014 rows=44 loops=2)
                                Filter: (status = 'approved'::vendor_status)
                                Rows Removed by Filter: 6
                                Buffers: shared hit=4
Planning:
  Buffers: shared hit=4
Planning Time: 0.215 ms
Execution Time: 22.085 ms
```

## Q2 title search ILIKE '%calculus%'

```sql
    select p.id, p.title from products p join vendors v on v.id = p.vendor_id
    where p.status = 'published' and v.status = 'approved' and p.title ilike $1 order by p.created_at desc, p.id desc limit 25
```

```
Limit  (cost=4312.42..4312.49 rows=25 width=44) (actual time=47.221..47.228 rows=25 loops=1)
  Buffers: shared hit=2697
  ->  Sort  (cost=4312.42..4321.50 rows=3632 width=44) (actual time=47.219..47.224 rows=25 loops=1)
        Sort Key: p.created_at DESC, p.id DESC
        Sort Method: top-N heapsort  Memory: 29kB
        Buffers: shared hit=2697
        ->  Hash Join  (cost=3.17..4209.93 rows=3632 width=44) (actual time=0.075..46.795 rows=3395 loops=1)
              Hash Cond: (p.vendor_id = v.id)
              Buffers: shared hit=2697
              ->  Seq Scan on products p  (cost=0.00..4195.00 rows=4127 width=48) (actual time=0.005..46.261 rows=3863 loops=1)
                    Filter: ((title ~~* '%calculus%'::text) AND (status = 'published'::product_status))
                    Rows Removed by Filter: 96137
                    Buffers: shared hit=2695
              ->  Hash  (cost=2.62..2.62 rows=44 width=4) (actual time=0.013..0.014 rows=44 loops=1)
                    Buckets: 1024  Batches: 1  Memory Usage: 10kB
                    Buffers: shared hit=2
                    ->  Seq Scan on vendors v  (cost=0.00..2.62 rows=44 width=4) (actual time=0.003..0.008 rows=44 loops=1)
                          Filter: (status = 'approved'::vendor_status)
                          Rows Removed by Filter: 6
                          Buffers: shared hit=2
Planning:
  Buffers: shared hit=4
Planning Time: 0.315 ms
Execution Time: 47.256 ms
```

## Q2b rare-term search ILIKE '%tanenbaum%'

```sql
    select p.id, p.title from products p join vendors v on v.id = p.vendor_id
    where p.status = 'published' and v.status = 'approved' and p.title ilike $1 order by p.created_at desc, p.id desc limit 25
```

```
Limit  (cost=4245.40..4245.47 rows=25 width=44) (actual time=46.984..46.989 rows=25 loops=1)
  Buffers: shared hit=2795
  ->  Sort  (cost=4245.40..4247.24 rows=734 width=44) (actual time=46.982..46.984 rows=25 loops=1)
        Sort Key: p.created_at DESC, p.id DESC
        Sort Method: top-N heapsort  Memory: 30kB
        Buffers: shared hit=2795
        ->  Nested Loop  (cost=0.15..4224.69 rows=734 width=44) (actual time=0.111..46.872 rows=785 loops=1)
              Buffers: shared hit=2795
              ->  Seq Scan on products p  (cost=0.00..4195.00 rows=834 width=48) (actual time=0.049..46.503 rows=882 loops=1)
                    Filter: ((title ~~* '%tanenbaum%'::text) AND (status = 'published'::product_status))
                    Rows Removed by Filter: 99118
                    Buffers: shared hit=2695
              ->  Memoize  (cost=0.15..0.19 rows=1 width=4) (actual time=0.000..0.000 rows=1 loops=882)
                    Cache Key: p.vendor_id
                    Cache Mode: logical
                    Hits: 832  Misses: 50  Evictions: 0  Overflows: 0  Memory Usage: 5kB
                    Buffers: shared hit=100
                    ->  Index Scan using vendors_pkey on vendors v  (cost=0.14..0.18 rows=1 width=4) (actual time=0.001..0.001 rows=1 loops=50)
                          Index Cond: (id = p.vendor_id)
                          Filter: (status = 'approved'::vendor_status)
                          Rows Removed by Filter: 0
                          Buffers: shared hit=100
Planning:
  Buffers: shared hit=4
Planning Time: 0.327 ms
Execution Time: 47.020 ms
```

## Q3 buyer order history (FK index already present, for contrast)

```sql
    select o.id, o.status, o.total_cents from orders o where o.buyer_id = $1 order by o.created_at desc, o.id desc limit 100
```

```
Limit  (cost=462.76..463.01 rows=100 width=20) (actual time=0.110..0.119 rows=100 loops=1)
  Buffers: shared hit=168
  ->  Sort  (cost=462.76..463.31 rows=220 width=20) (actual time=0.110..0.113 rows=100 loops=1)
        Sort Key: created_at DESC, id DESC
        Sort Method: quicksort  Memory: 38kB
        Buffers: shared hit=168
        ->  Bitmap Heap Scan on orders o  (cost=6.00..454.35 rows=220 width=20) (actual time=0.017..0.082 rows=195 loops=1)
              Recheck Cond: (buyer_id = 300)
              Heap Blocks: exact=166
              Buffers: shared hit=168
              ->  Bitmap Index Scan on orders_buyer_idx  (cost=0.00..5.94 rows=220 width=0) (actual time=0.007..0.007 rows=195 loops=1)
                    Index Cond: (buyer_id = 300)
                    Buffers: shared hit=2
Planning Time: 0.025 ms
Execution Time: 0.130 ms
```

## Q4 catalogue by price, deep page via OFFSET 20000

```sql
    select p.id, p.price_cents from products p join vendors v on v.id = p.vendor_id
    where p.status = 'published' and v.status = 'approved' order by p.price_cents asc, p.id asc offset 20000 limit 25
```

```
Limit  (cost=10291.57..10291.63 rows=25 width=8) (actual time=41.775..41.785 rows=25 loops=1)
  Buffers: shared hit=2697
  ->  Sort  (cost=10241.57..10439.02 rows=78980 width=8) (actual time=40.144..41.190 rows=20025 loops=1)
        Sort Key: p.price_cents, p.id
        Sort Method: top-N heapsort  Memory: 2862kB
        Buffers: shared hit=2697
        ->  Hash Join  (cost=3.17..4203.74 rows=78980 width=8) (actual time=0.023..22.136 rows=79086 loops=1)
              Hash Cond: (p.vendor_id = v.id)
              Buffers: shared hit=2697
              ->  Seq Scan on products p  (cost=0.00..3945.00 rows=89750 width=12) (actual time=0.005..13.702 rows=89851 loops=1)
                    Filter: (status = 'published'::product_status)
                    Rows Removed by Filter: 10149
                    Buffers: shared hit=2695
              ->  Hash  (cost=2.62..2.62 rows=44 width=4) (actual time=0.013..0.016 rows=44 loops=1)
                    Buckets: 1024  Batches: 1  Memory Usage: 10kB
                    Buffers: shared hit=2
                    ->  Seq Scan on vendors v  (cost=0.00..2.62 rows=44 width=4) (actual time=0.003..0.008 rows=44 loops=1)
                          Filter: (status = 'approved'::vendor_status)
                          Rows Removed by Filter: 6
                          Buffers: shared hit=2
Planning:
  Buffers: shared hit=4
Planning Time: 0.211 ms
Execution Time: 41.816 ms
```

## Q5 catalogue by price, same deep page via keyset

```sql
    select p.id, p.price_cents from products p join vendors v on v.id = p.vendor_id
    where p.status = 'published' and v.status = 'approved' and (p.price_cents, p.id) > ($1, $2) order by p.price_cents asc, p.id asc limit 25
```

```
Limit  (cost=5818.33..5821.21 rows=25 width=8) (actual time=13.113..16.216 rows=25 loops=1)
  Buffers: shared hit=2753
  ->  Gather Merge  (cost=5818.33..9806.07 rows=34676 width=8) (actual time=13.111..16.212 rows=25 loops=1)
        Workers Planned: 1
        Workers Launched: 1
        Buffers: shared hit=2753
        ->  Sort  (cost=4818.32..4905.01 rows=34676 width=8) (actual time=11.573..11.576 rows=21 loops=2)
              Sort Key: p.price_cents, p.id
              Sort Method: top-N heapsort  Memory: 26kB
              Buffers: shared hit=2753
              Worker 0:  Sort Method: top-N heapsort  Memory: 26kB
              ->  Hash Join  (cost=3.17..3839.79 rows=34676 width=8) (actual time=0.066..9.345 rows=29543 loops=2)
                    Hash Cond: (p.vendor_id = v.id)
                    Buffers: shared hit=2746
                    ->  Parallel Seq Scan on products p  (cost=0.00..3724.41 rows=39405 width=12) (actual time=0.006..6.115 rows=33582 loops=2)
                          Filter: ((status = 'published'::product_status) AND (ROW(price_cents, id) > ROW(87200, 66519)))
                          Rows Removed by Filter: 16418
                          Buffers: shared hit=2695
                    ->  Hash  (cost=2.62..2.62 rows=44 width=4) (actual time=0.020..0.020 rows=44 loops=2)
                          Buckets: 1024  Batches: 1  Memory Usage: 10kB
                          Buffers: shared hit=4
                          ->  Seq Scan on vendors v  (cost=0.00..2.62 rows=44 width=4) (actual time=0.005..0.012 rows=44 loops=2)
                                Filter: (status = 'approved'::vendor_status)
                                Rows Removed by Filter: 6
                                Buffers: shared hit=4
Planning:
  Buffers: shared hit=4
Planning Time: 0.189 ms
Execution Time: 16.241 ms
```
