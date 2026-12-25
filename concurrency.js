const concurrencyCards = [
  {
    title: "Join parallel squares",
    pattern: "Goroutine lifetimes",
    difficulty: "Easy",
    prompt: "Write Squares(values []int) []int. For this small batch, start one goroutine per value, then return the squares in input order.",
    checks: [
      "Each goroutine writes to its own output index.",
      "Return only after all goroutines finish. Avoid time.Sleep.",
      "An empty input returns an empty result.",
    ],
    clue: "The caller needs every result before it can continue, even if each task finishes at a different time.",
    idea: "Register each task before starting it. Each goroutine defers Done, and the caller waits before reading the results. The same result slice can be used when each worker writes a different element.",
    example: "For [3, 4], the worker for 4 may finish first. It writes 16 at index 1, so the final result is still [9, 16].",
    go: `// Import "sync".
func Squares(values []int) []int {
    results := make([]int, len(values))
    var wg sync.WaitGroup
    for i, value := range values {
        wg.Add(1)
        go func(i, value int) {
            defer wg.Done()
            results[i] = value * value
        }(i, value)
    }
    wg.Wait()
    return results
}`,
    reference: { label: "Go sync.WaitGroup", url: "https://pkg.go.dev/sync#WaitGroup" },
  },
  {
    title: "Give each goroutine its own input",
    pattern: "Goroutine lifetimes",
    difficulty: "Easy",
    prompt: "A loop updates one name variable declared outside the loop, then starts a goroutine that reads it. Diagnose the bug and write NameLengths(names []string) []int to return each name’s byte length without sharing that variable between goroutines.",
    checks: [
      "Each goroutine gets the name from the iteration that started it.",
      "Return lengths in input order after all work completes.",
      "For ASCII input [\"hi\", \"golang\"], return [2, 6].",
    ],
    clue: "A closure may share the variable itself. Writing to that same variable in the next iteration can race with a read.",
    idea: "Pass the current name and index as arguments to the launched function. The arguments are evaluated in the caller before the new goroutine runs. Pass immutable input or agree on ownership of any mutable data.",
    example: "The goroutine started for \"hi\" gets its own argument value even if the loop reaches \"golang\" before that goroutine starts.",
    go: `// Import "sync".
func NameLengths(names []string) []int {
    lengths := make([]int, len(names))
    var wg sync.WaitGroup
    for i, name := range names {
        wg.Add(1)
        go func(index int, input string) {
            defer wg.Done()
            lengths[index] = len(input)
        }(i, name)
    }
    wg.Wait()
    return lengths
}`,
    reference: { label: "Go statements", url: "https://go.dev/ref/spec#Go_statements" },
  },
  {
    title: "Unblock a producer and consumer",
    pattern: "Channels and ownership",
    difficulty: "Easy",
    prompt: "Two sends happen in one goroutine before its first receive. Explain where that program blocks with channel capacities 0 and 1. Then write a version that sends 2 and 3 over an unbuffered channel and returns their sum.",
    checks: [
      "A capacity of 0 blocks on the first send. A capacity of 1 blocks on the second.",
      "The rewritten function returns 5.",
      "The producer can finish without sleeping or waiting on an extra receive.",
    ],
    clue: "An unbuffered send needs a ready receiver. A buffered send needs a free slot.",
    idea: "Run the producer and consumer concurrently so they can meet at each send. A fixed number of receives is enough here. Use channel closure when the receiver does not know the number of values.",
    example: "With a one-slot channel, sending 2 fills the slot. Sending 3 cannot finish until another goroutine receives 2.",
    go: `func SumPair() int {
    values := make(chan int)
    go func() {
        values <- 2
        values <- 3
    }()
    first := <-values
    second := <-values
    return first + second
}`,
    reference: { label: "Go channel types", url: "https://go.dev/ref/spec#Channel_types" },
  },
  {
    title: "Close a finite channel stream",
    pattern: "Channels and ownership",
    difficulty: "Easy",
    prompt: "Write Stream(values []int) <-chan int. A caller should be able to range over the results and stop when the producer finishes.",
    checks: [
      "Emit the values in input order.",
      "An empty input closes the channel and the caller’s range terminates.",
      "Only the producer closes the output. The caller drains it.",
    ],
    clue: "The receiver does not know how many messages to expect. It needs a signal that no sender will send again.",
    idea: "Expose the channel as receive-only. The goroutine that owns the sends closes the channel when the stream is finished. If consumers might stop early, add a cancellation path so a send cannot block forever.",
    example: "For [0, 4], the receiver gets two values, including the real zero, then its loop ends when the channel is closed.",
    go: `func Stream(values []int) <-chan int {
    out := make(chan int)
    go func() {
        defer close(out)
        for _, value := range values {
            out <- value
        }
    }()
    return out
}`,
    reference: { label: "Go close semantics", url: "https://go.dev/ref/spec#Close" },
  },
  {
    title: "Build a race-free counter",
    pattern: "Shared state and races",
    difficulty: "Easy",
    prompt: "Implement Counter.Inc and Counter.Value so multiple goroutines can update and read the same counter.",
    checks: [
      "Protect both reads and updates with the same mutex.",
      "After joining 100 workers that each increment once, Value returns 100.",
      "Exercise concurrent reads and writes with go test -race.",
    ],
    clue: "An increment reads and writes the same variable. Concurrent readers need synchronization too.",
    idea: "Keep the field private and lock around every access. Join the worker goroutines before checking the final value. The race detector reports races on paths that actually run.",
    example: "Without synchronization, two workers can both read 7 and each write 8. With the lock, the second worker reads 8 and writes 9.",
    go: `// Import "sync".
type Counter struct {
    mu sync.Mutex
    n  int
}

func (c *Counter) Inc() {
    c.mu.Lock()
    c.n++
    c.mu.Unlock()
}

func (c *Counter) Value() int {
    c.mu.Lock()
    defer c.mu.Unlock()
    return c.n
}`,
    reference: { label: "Go race detector", url: "https://go.dev/doc/articles/race_detector" },
  },
  {
    title: "Fix a two-lock transfer deadlock",
    pattern: "Shared state and races",
    difficulty: "Medium",
    prompt: "Two transfers lock the source account first and the destination second. Explain how simultaneous A → B and B → A transfers can deadlock. Implement a small ledger with one lock covering both balance updates.",
    checks: [
      "A transfer with insufficient funds or an unknown account changes neither balance.",
      "Concurrent transfers preserve the sum of all balances.",
      "Readers use the same lock and never observe only half of a transfer.",
    ],
    clue: "Each goroutine can hold one lock and wait for the other. Opposite acquisition orders form a cycle.",
    idea: "One ledger mutex keeps the balance check, debit, and credit within the same critical section. If you later use one lock per account, every transfer needs a consistent order for acquiring two distinct locks.",
    example: "With one mutex, A → B completes and releases the lock before B → A can change either balance.",
    go: `// Import "sync". Initialize balances before starting concurrent calls.
type Ledger struct {
    mu       sync.Mutex
    balances map[string]int
}

func (l *Ledger) Transfer(from, to string, amount int) bool {
    l.mu.Lock()
    defer l.mu.Unlock()
    source, sourceOK := l.balances[from]
    _, destinationOK := l.balances[to]
    if !sourceOK || !destinationOK || amount <= 0 || source < amount {
        return false
    }
    l.balances[from] -= amount
    l.balances[to] += amount
    return true
}

func (l *Ledger) Balance(account string) (int, bool) {
    l.mu.Lock()
    defer l.mu.Unlock()
    value, ok := l.balances[account]
    return value, ok
}`,
    reference: { label: "Go sync.Mutex", url: "https://pkg.go.dev/sync#Mutex" },
  },
  {
    title: "Bound a receive with a timer",
    pattern: "Select and cancellation",
    difficulty: "Medium",
    prompt: "Implement ReadWithin(values <-chan int, budget time.Duration) (int, bool). Return the value if the receive wins. Return false if the channel is closed and drained or the timer wins.",
    checks: [
      "A value of 0 received before the timeout still returns true.",
      "No polling or repeated timer creation.",
      "If the timer and receive are ready together, either outcome is valid.",
    ],
    clue: "The caller must wait on two signals. It cannot pause forever for one input.",
    idea: "Create one timer and select between the input and the timer channel. Stop it on return. Use the receive boolean to distinguish a zero message from a closed and drained channel.",
    example: "With a 50 ms budget and no value arriving, the receive cannot proceed, so the timer case can end the wait.",
    go: `// Import "time".
func ReadWithin(values <-chan int, budget time.Duration) (int, bool) {
    timer := time.NewTimer(budget)
    defer timer.Stop()
    select {
    case value, ok := <-values:
        return value, ok
    case <-timer.C:
        return 0, false
    }
}`,
    reference: { label: "Go select statements", url: "https://go.dev/ref/spec#Select_statements" },
  },
  {
    title: "Cancel a blocked sender",
    pattern: "Select and cancellation",
    difficulty: "Medium",
    prompt: "Implement CancellableStream(ctx, values) with an output channel and a completion channel. A consumer reads one value and then cancels. Make sure the producer can exit even when nobody drains the output.",
    checks: [
      "Cancellation can unblock the producer while it waits to send.",
      "The producer closes its output and then signals completion.",
      "Verify completion by waiting on done with a deadline.",
    ],
    clue: "A producer can leak when a consumer stops reading and the producer remains blocked on a send.",
    idea: "Select on ctx.Done and the send together. The caller cancels once it is done reading. The producer owns both output closure and the completion signal.",
    example: "After consuming the first of [2, 4, 6], cancel the context. The producer can exit even if it is already waiting to send 4.",
    go: `// Import "context".
func CancellableStream(ctx context.Context, values []int) (<-chan int, <-chan struct{}) {
    out := make(chan int)
    done := make(chan struct{})
    go func() {
        defer close(done)
        defer close(out)
        for _, value := range values {
            select {
            case out <- value:
            case <-ctx.Done():
                return
            }
        }
    }()
    return out, done
}`,
    reference: { label: "Go pipelines and cancellation", url: "https://go.dev/blog/pipelines" },
  },
  {
    title: "Propagate a deadline through a receive",
    pattern: "Select and cancellation",
    difficulty: "Medium",
    prompt: "Write CollectWithDeadline(parent, input, budget). Collect values until the input closes or the overall deadline expires. Return the partial values with an error if cancellation interrupts collection.",
    checks: [
      "A closed input returns all received values and a nil error during normal completion.",
      "Parent cancellation and a local deadline both unblock a waiting receive.",
      "The timeout covers the whole operation and is not restarted per item.",
    ],
    clue: "You need one lifetime for the entire operation, and an outer caller may cancel first.",
    idea: "Derive one context with a timeout from the caller’s context and defer its cancel function. Watch ctx.Done while blocked on input. Report ctx.Err when cancellation interrupts the collection.",
    example: "If input sends 4 and then stops sending, a 20 ms deadline can return [4] and context.DeadlineExceeded.",
    go: `// Import "context" and "time".
func CollectWithDeadline(parent context.Context, input <-chan int, budget time.Duration) ([]int, error) {
    ctx, cancel := context.WithTimeout(parent, budget)
    defer cancel()

    var values []int
    for {
        if err := ctx.Err(); err != nil {
            return values, err
        }
        select {
        case <-ctx.Done():
            return values, ctx.Err()
        case value, ok := <-input:
            if !ok {
                return values, nil
            }
            values = append(values, value)
        }
    }
}`,
    reference: { label: "Go context deadlines", url: "https://pkg.go.dev/context#WithTimeout" },
  },
  {
    title: "Limit concurrency with a worker pool",
    pattern: "Worker pools and pipelines",
    difficulty: "Medium",
    prompt: "Square a large batch with at most k worker goroutines. Return results in input order even when individual jobs finish out of order. Use one worker when k is below 1.",
    checks: [
      "Start at most k workers for k ≥ 1, regardless of the number of jobs.",
      "Close the jobs channel after submission, then wait for workers to exit.",
      "With values [4, 1, 3] and two workers, return [16, 1, 9].",
    ],
    clue: "One goroutine per item can make concurrency grow with input size. The requested limit is lower than the size of the batch.",
    idea: "Start a fixed set of workers. Send indices over a shared jobs channel so a worker can write its output at the correct position. End every worker’s receive loop by closing the jobs channel once.",
    example: "With two workers and three jobs, the third send waits for an available worker. The answer stays ordered by index.",
    go: `// Import "sync".
func PoolSquares(values []int, k int) []int {
    results := make([]int, len(values))
    if len(values) == 0 {
        return results
    }
    if k < 1 {
        k = 1
    }
    if k > len(values) {
        k = len(values)
    }

    jobs := make(chan int)
    var wg sync.WaitGroup
    for worker := 0; worker < k; worker++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            for i := range jobs {
                results[i] = values[i] * values[i]
            }
        }()
    }
    for i := range values {
        jobs <- i
    }
    close(jobs)
    wg.Wait()
    return results
}`,
    reference: { label: "Go pipelines and cancellation", url: "https://go.dev/blog/pipelines" },
  },
  {
    title: "Merge channels without leaking goroutines",
    pattern: "Worker pools and pipelines",
    difficulty: "Hard",
    prompt: "Write Merge(ctx, inputs ...) <-chan int. Forward values from several inputs into one output, and make forwarding stop even if the consumer cancels before draining.",
    checks: [
      "Close the output exactly once after all forwarders stop.",
      "Cancellation unblocks a forwarder waiting to receive or send.",
      "With no inputs or all inputs closed, the output closes. Ignore nil inputs.",
    ],
    clue: "Several goroutines share one outbound channel, so no individual sender knows when the last send has finished.",
    idea: "Use one forwarder per input and one coordinator to close the output after joining all forwarders. Observe cancellation at both blocking operations. Upstream producers also need to honor the shared cancellation signal.",
    example: "If input A closes while B still has values, A’s forwarder exits but B continues. The output closes only when B also finishes or cancellation stops it.",
    go: `// Import "context" and "sync".
func Merge(ctx context.Context, inputs ...<-chan int) <-chan int {
    out := make(chan int)
    var wg sync.WaitGroup
    for _, input := range inputs {
        if input == nil {
            continue
        }
        wg.Add(1)
        go func(in <-chan int) {
            defer wg.Done()
            for {
                select {
                case <-ctx.Done():
                    return
                case value, ok := <-in:
                    if !ok {
                        return
                    }
                    select {
                    case out <- value:
                    case <-ctx.Done():
                        return
                    }
                }
            }
        }(input)
    }
    go func() {
        wg.Wait()
        close(out)
    }()
    return out
}`,
    reference: { label: "Go pipelines and cancellation", url: "https://go.dev/blog/pipelines" },
  },
  {
    title: "Cancel sibling work on the first error",
    pattern: "Worker pools and pipelines",
    difficulty: "Medium",
    prompt: "Run a list of tasks of type func(context.Context) error. Return the first reported error, cancel the context of sibling tasks, and wait for all started tasks to return.",
    checks: [
      "Pass the derived context to each task.",
      "After one task fails, siblings that watch cancellation can exit.",
      "Return nil if all tasks succeed. Return only after the group finishes.",
    ],
    clue: "You need to join a group and propagate errors and cancellation through it.",
    idea: "Use errgroup.WithContext. The group cancels the derived context when a task first returns an error, and Wait joins the tasks before returning that error. Cancellation is cooperative. Each task must check its context or use context-aware operations.",
    example: "If one task rejects an input and another task is waiting on its context, the waiting task can stop when the error cancels the group.",
    go: `// Import "context" and "golang.org/x/sync/errgroup".
func RunTasks(parent context.Context, tasks []func(context.Context) error) error {
    group, ctx := errgroup.WithContext(parent)
    for _, task := range tasks {
        run := task
        group.Go(func() error {
            return run(ctx)
        })
    }
    return group.Wait()
}`,
    reference: { label: "Go errgroup.WithContext", url: "https://pkg.go.dev/golang.org/x/sync/errgroup#WithContext" },
  },
  {
    title: "Return the first replica result",
    pattern: "Worker pools and pipelines",
    difficulty: "Hard",
    prompt: "Given replicas of type func(context.Context) string, start them together and return the first result. Also return if the parent cancels. If both cases are ready when select runs, either outcome is acceptable. Tell remaining replicas to stop and let late senders exit.",
    checks: [
      "Reject an empty replica list.",
      "A single fast result can complete the call before other replicas finish.",
      "Stop waiting on parent cancellation or deadline.",
      "A late replica does not remain blocked sending after the caller returns.",
    ],
    clue: "You want the first of several results. Once you have it, the other sends are no longer useful.",
    idea: "Derive a cancelable context and defer cancel so every return path signals the replicas. Use a buffered result and make sends selectable on cancellation. A replica itself must honor its context for its computation to stop promptly.",
    example: "If A publishes its result first and the parent is still active, return A’s result and signal B to stop. B can exit even if it already finished its computation.",
    go: `// Import "context" and "errors".
func FirstReplica(parent context.Context, replicas []func(context.Context) string) (string, error) {
    if len(replicas) == 0 {
        return "", errors.New("no replicas")
    }
    ctx, cancel := context.WithCancel(parent)
    defer cancel()

    results := make(chan string, 1)
    for _, replica := range replicas {
        go func(run func(context.Context) string) {
            result := run(ctx)
            select {
            case results <- result:
            case <-ctx.Done():
            }
        }(replica)
    }
    select {
    case result := <-results:
        return result, nil
    case <-parent.Done():
        return "", parent.Err()
    }
}`,
    reference: { label: "Go pipelines and cancellation", url: "https://go.dev/blog/pipelines" },
  },
];
