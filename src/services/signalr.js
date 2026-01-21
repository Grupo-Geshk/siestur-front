// src/services/signalr.js
import * as signalR from "@microsoft/signalr";
import { API_BASE } from "../api/config";
import { getToken } from "../utils/auth";

/**
 * Centralized SignalR service for managing hub connections
 * Ensures singleton pattern and automatic reconnection
 */
class SignalRService {
  constructor() {
    this.turnsConnection = null;
    this.windowsConnection = null;
    this.videosConnection = null;
  }

  /**
   * Create a SignalR connection with proper configuration
   * @param {string} hubPath - Hub endpoint path (e.g., "/hubs/turns")
   * @returns {HubConnection}
   */
  createConnection(hubPath) {
    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`${API_BASE}${hubPath}`, {
        accessTokenFactory: () => getToken(),
        skipNegotiation: false, // Let SignalR negotiate transport
        transport: signalR.HttpTransportType.WebSockets,
      })
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: (retryContext) => {
          // Exponential backoff: 0s, 2s, 10s, 30s, then 30s
          if (retryContext.previousRetryCount === 0) return 0;
          if (retryContext.previousRetryCount === 1) return 2000;
          if (retryContext.previousRetryCount === 2) return 10000;
          return 30000;
        },
      })
      .configureLogging(signalR.LogLevel.Information)
      .build();

    // Connection event handlers
    connection.onreconnecting((error) => {
      console.warn(`SignalR ${hubPath} reconnecting:`, error);
    });

    connection.onreconnected((connectionId) => {
      console.log(`SignalR ${hubPath} reconnected:`, connectionId);
    });

    connection.onclose((error) => {
      console.error(`SignalR ${hubPath} connection closed:`, error);
    });

    return connection;
  }

  /**
   * Start Turns Hub connection
   * @returns {Promise<HubConnection>}
   */
  async startTurnsHub() {
    // If already connected or connecting, return existing connection
    if (this.turnsConnection?.state === signalR.HubConnectionState.Connected ||
        this.turnsConnection?.state === signalR.HubConnectionState.Connecting) {
      return this.turnsConnection;
    }

    // Only create new connection if none exists or it's disconnected
    if (!this.turnsConnection ||
        this.turnsConnection.state === signalR.HubConnectionState.Disconnected) {
      this.turnsConnection = this.createConnection("/hubs/turns");
    }

    try {
      await this.turnsConnection.start();
      console.log("✅ Turns Hub connected");
      return this.turnsConnection;
    } catch (error) {
      console.error("❌ Failed to start Turns Hub:", error);
      throw error;
    }
  }

  /**
   * Start Windows Hub connection
   * @returns {Promise<HubConnection>}
   */
  async startWindowsHub() {
    // If already connected or connecting, return existing connection
    if (this.windowsConnection?.state === signalR.HubConnectionState.Connected ||
        this.windowsConnection?.state === signalR.HubConnectionState.Connecting) {
      return this.windowsConnection;
    }

    // Only create new connection if none exists or it's disconnected
    if (!this.windowsConnection ||
        this.windowsConnection.state === signalR.HubConnectionState.Disconnected) {
      this.windowsConnection = this.createConnection("/hubs/windows");
    }

    try {
      await this.windowsConnection.start();
      console.log("✅ Windows Hub connected");
      return this.windowsConnection;
    } catch (error) {
      console.error("❌ Failed to start Windows Hub:", error);
      throw error;
    }
  }

  /**
   * Start Videos Hub connection
   * @returns {Promise<HubConnection>}
   */
  async startVideosHub() {
    if (this.videosConnection?.state === signalR.HubConnectionState.Connected) {
      return this.videosConnection;
    }

    if (!this.videosConnection) {
      this.videosConnection = this.createConnection("/hubs/videos");
    }

    try {
      await this.videosConnection.start();
      console.log("✅ Videos Hub connected");
      return this.videosConnection;
    } catch (error) {
      console.error("❌ Failed to start Videos Hub:", error);
      throw error;
    }
  }

  /**
   * Stop all hub connections
   */
  async stopAll() {
    const promises = [];

    if (this.turnsConnection) {
      promises.push(this.turnsConnection.stop());
      this.turnsConnection = null;
    }
    if (this.windowsConnection) {
      promises.push(this.windowsConnection.stop());
      this.windowsConnection = null;
    }
    if (this.videosConnection) {
      promises.push(this.videosConnection.stop());
      this.videosConnection = null;
    }

    await Promise.all(promises);
    console.log("🔌 All SignalR connections stopped");
  }

  /**
   * Subscribe to Turns Hub events
   * Events based on backend implementation:
   * - turns:created - New turn created
   * - turns:updated - Turn status changed (CALLED, SERVING, DONE, SKIPPED)
   * - turns:reset - Day reset occurred
   *
   * @param {object} handlers - Event handler functions
   * @example
   * signalrService.onTurnsEvents({
   *   created: (turn) => console.log('Turn created:', turn),
   *   updated: (turn) => console.log('Turn updated:', turn),
   *   reset: () => console.log('Day reset'),
   * });
   */
  onTurnsEvents(handlers) {
    if (!this.turnsConnection) {
      throw new Error("Turns Hub not connected. Call startTurnsHub() first.");
    }

    if (handlers.created) {
      this.turnsConnection.on("turns:created", handlers.created);
    }
    if (handlers.updated) {
      this.turnsConnection.on("turns:updated", handlers.updated);
    }
    if (handlers.reset) {
      this.turnsConnection.on("turns:reset", handlers.reset);
    }
  }

  /**
   * Subscribe to Windows Hub events
   * Events based on backend implementation:
   * - windows:updated - Window state changed
   * - windows:bell - Bell triggered
   *
   * @param {object} handlers - Event handler functions
   */
  onWindowsEvents(handlers) {
    if (!this.windowsConnection) {
      throw new Error("Windows Hub not connected. Call startWindowsHub() first.");
    }

    if (handlers.updated) {
      this.windowsConnection.on("windows:updated", handlers.updated);
    }
    if (handlers.bell) {
      this.windowsConnection.on("windows:bell", handlers.bell);
    }
  }

  /**
   * Subscribe to Videos Hub events
   * Events based on backend implementation:
   * - videos:updated - Video playlist changed
   *
   * @param {Function} handler - Event handler function
   */
  onVideosUpdated(handler) {
    if (!this.videosConnection) {
      throw new Error("Videos Hub not connected. Call startVideosHub() first.");
    }

    this.videosConnection.on("videos:updated", handler);
  }

  /**
   * Remove all event handlers from Turns Hub
   */
  offTurnsEvents() {
    if (this.turnsConnection) {
      this.turnsConnection.off("turns:created");
      this.turnsConnection.off("turns:updated");
      this.turnsConnection.off("turns:reset");
    }
  }

  /**
   * Remove all event handlers from Windows Hub
   */
  offWindowsEvents() {
    if (this.windowsConnection) {
      this.windowsConnection.off("windows:updated");
      this.windowsConnection.off("windows:bell");
    }
  }

  /**
   * Remove all event handlers from Videos Hub
   */
  offVideosEvents() {
    if (this.videosConnection) {
      this.videosConnection.off("videos:updated");
    }
  }
}

// Export singleton instance
export default new SignalRService();
