const rows = [
['The engineering mindset','What is a system?|Abstraction and decomposition|Functional and non-functional requirements|Constraints, invariants and trade-offs'],
['Inside a computer','Binary and data representation|CPU and instructions|Memory and storage|Processes and threads|Concurrency vs parallelism|Resource contention'],
['Communication between computers','Networks and packets|IP addresses and ports|DNS resolution|TCP and UDP|HTTP and HTTPS|TLS|Serialisation and APIs|RPC and connection pools'],
['Performance engineering','Latency and throughput|Bandwidth|Percentiles|Capacity estimation|Queues and waiting time|Little’s Law|Bottlenecks and saturation'],
['The single-server application','Client-server model|Application lifecycle|Stateful and stateless systems|In-memory state|Persistent storage|Anatomy of a request'],
['Scaling applications','Vertical scaling|Horizontal scaling|Load balancing|Reverse proxies|API gateways|Autoscaling|Shared resource bottlenecks'],
['Databases and storage','Files and persistence|Relational data modelling|Indexes|B-trees|LSM trees|Query execution|SQL and NoSQL|OLTP and OLAP|Write-ahead logs'],
['Transactions and concurrency','Race conditions|Atomic operations|ACID|Isolation levels|MVCC|Optimistic locking|Pessimistic locking|Deadlocks'],
['Caching','Temporal locality|Cache-aside|Write-through and write-back|TTL|Eviction policies|Invalidation|Cache stampedes|Hot keys'],
['Replication and availability','Leader-follower replication|Synchronous replication|Asynchronous replication|Replication lag|Read consistency|Failover|Quorums|Split brain'],
['Partitioning and distributed storage','Horizontal partitioning|Range partitioning|Hash partitioning|Consistent hashing|Hot partitions|Rebalancing|Distributed queries'],
['Messaging and event-driven systems','Synchronous and asynchronous systems|Message queues|Publish-subscribe|Kafka partitions|Consumer groups|Acknowledgements|Delivery guarantees|Backpressure'],
['Distributed systems theory','Partial failure|Network partitions|CAP and PACELC|Consistency models|Logical clocks|Consensus|Raft|Distributed locks and fencing'],
['Reliability and resilience','Timeouts|Retries|Exponential backoff and jitter|Circuit breakers|Bulkheads|Rate limiting|Load shedding|Dead-letter queues'],
['Distributed transactions','Dual writes|Transactional outbox|Change data capture|Idempotency|Saga orchestration|Saga choreography|Two-phase commit|Reconciliation'],
['Batch and stream processing','Batch processing|Stream processing|Event time|Windowing|Watermarks|Stateful aggregation|Checkpointing|Replay|Exactly-once semantics'],
['Financial systems','Representing money|Double-entry accounting|Ledgers|Payment state machines|Balance reservations|Settlement|Foreign exchange|Financial reconciliation'],
['Security and production operations','Authentication|Authorisation|Encryption|Metrics|Logging|Distributed tracing|SLIs and SLOs|Error budgets|Incident management|Disaster recovery'],
['Architecture case studies','URL shortener|Rate limiter|Distributed cache|Notification service|Transaction aggregation|Share sale system|Payment gateway|Chat application|Search engine|Video streaming|Distributed job scheduler'],
['Interview arena','Requirements gathering|Capacity estimation|Architecture whiteboarding|Progressive follow-ups|Timed mock interviews|Technical trade-offs|Assessment and feedback']];
export const curriculum=rows.map(([title,topics],i)=>{const id=String(i).padStart(2,'0');return {id,title,lessons:topics.split('|').map((title,j)=>({id:`${id}.${String(j+1).padStart(2,'0')}`,title,status:'planned'}))}});
export const lessons=curriculum.flatMap(c=>c.lessons);
export const findLesson=id=>lessons.find(l=>l.id===id);
export function searchCurriculum(query){const q=query.trim().toLowerCase();return curriculum.flatMap(c=>{const matches=c.title.toLowerCase().includes(q)||c.id.includes(q)?c.lessons:c.lessons.filter(l=>`${l.id} ${l.title}`.toLowerCase().includes(q));return matches.length?[{...c,lessons:matches}]:[]})}
