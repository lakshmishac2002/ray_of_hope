export interface TestCase {
  id: string;
  name: string;
  category: string;
  description: string;
  execute: () => Promise<TestResult>;
  dependencies?: string[];
  timeout?: number;
}

export interface TestResult {
  testId: string;
  status: 'passed' | 'failed' | 'skipped' | 'timeout';
  message: string;
  duration: number;
  details?: any;
  error?: Error;
  timestamp: Date;
}

export interface TestSuite {
  name: string;
  description: string;
  tests: TestCase[];
  setup?: () => Promise<void>;
  teardown?: () => Promise<void>;
}

export class TestRunner {
  private testSuites: TestSuite[] = [];
  private results: TestResult[] = [];
  private isRunning = false;
  private currentTest: string | null = null;

  addTestSuite(suite: TestSuite) {
    this.testSuites.push(suite);
  }

  async runAllTests(): Promise<TestResult[]> {
    if (this.isRunning) {
      throw new Error('Tests are already running');
    }

    this.isRunning = true;
    this.results = [];
    this.currentTest = null;

    try {
      for (const suite of this.testSuites) {
        await this.runTestSuite(suite);
      }
    } finally {
      this.isRunning = false;
      this.currentTest = null;
    }

    return this.results;
  }

  private async runTestSuite(suite: TestSuite): Promise<void> {
    console.log(`Running test suite: ${suite.name}`);

    // Run setup if provided
    if (suite.setup) {
      try {
        await suite.setup();
      } catch (error) {
        console.error(`Setup failed for suite ${suite.name}:`, error);
        // Skip all tests in this suite if setup fails
        for (const test of suite.tests) {
          this.results.push({
            testId: test.id,
            status: 'skipped',
            message: 'Skipped due to setup failure',
            duration: 0,
            timestamp: new Date(),
            error: error as Error
          });
        }
        return;
      }
    }

    // Run tests in order, respecting dependencies
    const executedTests = new Set<string>();
    const pendingTests = [...suite.tests];

    while (pendingTests.length > 0) {
      const readyTests = pendingTests.filter(test => 
        !test.dependencies || 
        test.dependencies.every(dep => executedTests.has(dep))
      );

      if (readyTests.length === 0) {
        // Circular dependency or missing dependency
        for (const test of pendingTests) {
          this.results.push({
            testId: test.id,
            status: 'skipped',
            message: 'Skipped due to unmet dependencies',
            duration: 0,
            timestamp: new Date()
          });
        }
        break;
      }

      // Execute ready tests
      for (const test of readyTests) {
        this.currentTest = test.name;
        const result = await this.runSingleTest(test);
        this.results.push(result);
        executedTests.add(test.id);
        
        // Remove from pending
        const index = pendingTests.indexOf(test);
        if (index > -1) {
          pendingTests.splice(index, 1);
        }
      }
    }

    // Run teardown if provided
    if (suite.teardown) {
      try {
        await suite.teardown();
      } catch (error) {
        console.error(`Teardown failed for suite ${suite.name}:`, error);
      }
    }
  }

  private async runSingleTest(test: TestCase): Promise<TestResult> {
    const startTime = Date.now();
    const timeout = test.timeout || 30000; // 30 second default timeout

    try {
      // Create a timeout promise
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Test timeout')), timeout);
      });

      // Race between test execution and timeout
      const result = await Promise.race([
        test.execute(),
        timeoutPromise
      ]);

      const duration = Date.now() - startTime;
      
      return {
        testId: test.id,
        status: result.status,
        message: result.message,
        duration,
        details: result.details,
        timestamp: new Date()
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      const isTimeout = error instanceof Error && error.message === 'Test timeout';
      
      return {
        testId: test.id,
        status: isTimeout ? 'timeout' : 'failed',
        message: isTimeout ? `Test timed out after ${timeout}ms` : (error as Error).message,
        duration,
        error: error as Error,
        timestamp: new Date()
      };
    }
  }

  getResults(): TestResult[] {
    return [...this.results];
  }

  getCurrentTest(): string | null {
    return this.currentTest;
  }

  isTestRunning(): boolean {
    return this.isRunning;
  }

  generateReport(): string {
    const totalTests = this.results.length;
    const passedTests = this.results.filter(r => r.status === 'passed').length;
    const failedTests = this.results.filter(r => r.status === 'failed').length;
    const skippedTests = this.results.filter(r => r.status === 'skipped').length;
    const timeoutTests = this.results.filter(r => r.status === 'timeout').length;

    const successRate = totalTests > 0 ? (passedTests / totalTests) * 100 : 0;
    const totalDuration = this.results.reduce((sum, r) => sum + r.duration, 0);

    return `
# Test Execution Report
Generated: ${new Date().toLocaleString()}

## Summary
- Total Tests: ${totalTests}
- Passed: ${passedTests}
- Failed: ${failedTests}
- Skipped: ${skippedTests}
- Timeout: ${timeoutTests}
- Success Rate: ${successRate.toFixed(1)}%
- Total Duration: ${totalDuration}ms

## Test Results
${this.results.map(result => `
### ${result.testId}
- Status: ${result.status.toUpperCase()}
- Message: ${result.message}
- Duration: ${result.duration}ms
- Timestamp: ${result.timestamp.toISOString()}
${result.details ? `- Details: ${JSON.stringify(result.details, null, 2)}` : ''}
${result.error ? `- Error: ${result.error.message}` : ''}
`).join('')}

## Performance Analysis
${this.results
  .filter(r => r.duration > 0)
  .sort((a, b) => b.duration - a.duration)
  .slice(0, 10)
  .map(r => `- ${r.testId}: ${r.duration}ms`)
  .join('\n')}

## Failed Tests
${this.results
  .filter(r => r.status === 'failed' || r.status === 'timeout')
  .map(r => `- ${r.testId}: ${r.message}`)
  .join('\n') || 'No failed tests'}
`;
  }
}

export const testRunner = new TestRunner();