# System Design Lab — canonical curriculum

20 chapters, 155 topics. Lessons 00.01 and 00.02 are ready. The remaining 153 topics are planned. Source of truth: `src/content/curriculum.mjs`.

## 00 · The engineering mindset

- 00.01 What is a system?
- 00.02 Abstraction and decomposition
- 00.03 Functional and non-functional requirements
- 00.04 Constraints, invariants and trade-offs

## 01 · Inside a computer

- 01.01 Binary and data representation
- 01.02 CPU and instructions
- 01.03 Memory and storage
- 01.04 Processes and threads
- 01.05 Concurrency vs parallelism
- 01.06 Resource contention

## 02 · Communication between computers

- 02.01 Networks and packets
- 02.02 IP addresses and ports
- 02.03 DNS resolution
- 02.04 TCP and UDP
- 02.05 HTTP and HTTPS
- 02.06 TLS
- 02.07 Serialisation and APIs
- 02.08 RPC and connection pools

## 03 · Performance engineering

- 03.01 Latency and throughput
- 03.02 Bandwidth
- 03.03 Percentiles
- 03.04 Capacity estimation
- 03.05 Queues and waiting time
- 03.06 Little’s Law
- 03.07 Bottlenecks and saturation

## 04 · The single-server application

- 04.01 Client-server model
- 04.02 Application lifecycle
- 04.03 Stateful and stateless systems
- 04.04 In-memory state
- 04.05 Persistent storage
- 04.06 Anatomy of a request

## 05 · Scaling applications

- 05.01 Vertical scaling
- 05.02 Horizontal scaling
- 05.03 Load balancing
- 05.04 Reverse proxies
- 05.05 API gateways
- 05.06 Autoscaling
- 05.07 Shared resource bottlenecks

## 06 · Databases and storage

- 06.01 Files and persistence
- 06.02 Relational data modelling
- 06.03 Indexes
- 06.04 B-trees
- 06.05 LSM trees
- 06.06 Query execution
- 06.07 SQL and NoSQL
- 06.08 OLTP and OLAP
- 06.09 Write-ahead logs

## 07 · Transactions and concurrency

- 07.01 Race conditions
- 07.02 Atomic operations
- 07.03 ACID
- 07.04 Isolation levels
- 07.05 MVCC
- 07.06 Optimistic locking
- 07.07 Pessimistic locking
- 07.08 Deadlocks

## 08 · Caching

- 08.01 Temporal locality
- 08.02 Cache-aside
- 08.03 Write-through and write-back
- 08.04 TTL
- 08.05 Eviction policies
- 08.06 Invalidation
- 08.07 Cache stampedes
- 08.08 Hot keys

## 09 · Replication and availability

- 09.01 Leader-follower replication
- 09.02 Synchronous replication
- 09.03 Asynchronous replication
- 09.04 Replication lag
- 09.05 Read consistency
- 09.06 Failover
- 09.07 Quorums
- 09.08 Split brain

## 10 · Partitioning and distributed storage

- 10.01 Horizontal partitioning
- 10.02 Range partitioning
- 10.03 Hash partitioning
- 10.04 Consistent hashing
- 10.05 Hot partitions
- 10.06 Rebalancing
- 10.07 Distributed queries

## 11 · Messaging and event-driven systems

- 11.01 Synchronous and asynchronous systems
- 11.02 Message queues
- 11.03 Publish-subscribe
- 11.04 Kafka partitions
- 11.05 Consumer groups
- 11.06 Acknowledgements
- 11.07 Delivery guarantees
- 11.08 Backpressure

## 12 · Distributed systems theory

- 12.01 Partial failure
- 12.02 Network partitions
- 12.03 CAP and PACELC
- 12.04 Consistency models
- 12.05 Logical clocks
- 12.06 Consensus
- 12.07 Raft
- 12.08 Distributed locks and fencing

## 13 · Reliability and resilience

- 13.01 Timeouts
- 13.02 Retries
- 13.03 Exponential backoff and jitter
- 13.04 Circuit breakers
- 13.05 Bulkheads
- 13.06 Rate limiting
- 13.07 Load shedding
- 13.08 Dead-letter queues

## 14 · Distributed transactions

- 14.01 Dual writes
- 14.02 Transactional outbox
- 14.03 Change data capture
- 14.04 Idempotency
- 14.05 Saga orchestration
- 14.06 Saga choreography
- 14.07 Two-phase commit
- 14.08 Reconciliation

## 15 · Batch and stream processing

- 15.01 Batch processing
- 15.02 Stream processing
- 15.03 Event time
- 15.04 Windowing
- 15.05 Watermarks
- 15.06 Stateful aggregation
- 15.07 Checkpointing
- 15.08 Replay
- 15.09 Exactly-once semantics

## 16 · Financial systems

- 16.01 Representing money
- 16.02 Double-entry accounting
- 16.03 Ledgers
- 16.04 Payment state machines
- 16.05 Balance reservations
- 16.06 Settlement
- 16.07 Foreign exchange
- 16.08 Financial reconciliation

## 17 · Security and production operations

- 17.01 Authentication
- 17.02 Authorisation
- 17.03 Encryption
- 17.04 Metrics
- 17.05 Logging
- 17.06 Distributed tracing
- 17.07 SLIs and SLOs
- 17.08 Error budgets
- 17.09 Incident management
- 17.10 Disaster recovery

## 18 · Architecture case studies

- 18.01 URL shortener
- 18.02 Rate limiter
- 18.03 Distributed cache
- 18.04 Notification service
- 18.05 Transaction aggregation
- 18.06 Share sale system
- 18.07 Payment gateway
- 18.08 Chat application
- 18.09 Search engine
- 18.10 Video streaming
- 18.11 Distributed job scheduler

## 19 · Interview arena

- 19.01 Requirements gathering
- 19.02 Capacity estimation
- 19.03 Architecture whiteboarding
- 19.04 Progressive follow-ups
- 19.05 Timed mock interviews
- 19.06 Technical trade-offs
- 19.07 Assessment and feedback
