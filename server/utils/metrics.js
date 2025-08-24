import os from 'os';

class Metrics {
    constructor() {
        this.metrics = {
            requests: 0,
            errors: 0,
            avgResponseTime: 0,
            totalResponseTime: 0,
            activeConnections: 0,
            memoryUsage: {}
        };
    }

    updateResponseTime(time) {
        this.metrics.totalResponseTime += time;
        this.metrics.requests++;
        this.metrics.avgResponseTime = this.metrics.totalResponseTime / this.metrics.requests;
    }

    incrementErrors() {
        this.metrics.errors++;
    }

    updateActiveConnections(count) {
        this.metrics.activeConnections = count;
    }

    getSystemMetrics() {
        return {
            memory: {
                total: os.totalmem(),
                free: os.freemem(),
                processUsage: process.memoryUsage()
            },
            cpu: os.loadavg(),
            uptime: process.uptime()
        };
    }

    getMetrics() {
        return {
            ...this.metrics,
            system: this.getSystemMetrics()
        };
    }
}

export default new Metrics();