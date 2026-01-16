import { Peer, DataConnection } from 'peerjs';
import { InventoryItem, InventoryStatus } from '../types';
import { v4 as uuidv4 } from 'uuid';

// Types for P2P Messages
type MessageType = 'SYNC_REQ' | 'SYNC_RESP' | 'UPDATE_ITEMS' | 'UPDATE_STATUS';

interface P2PMessage {
  type: MessageType;
  payload: any;
  dateStr?: string; // For scoped updates
}

let peer: Peer | null = null;
let connections: DataConnection[] = [];
let hostConnection: DataConnection | null = null;

// State needed for sync
let getCurrentItems: () => InventoryItem[];
let getCurrentStatus: (date: string) => InventoryStatus;
let onItemsReceived: (items: InventoryItem[]) => void;
let onStatusReceived: (date: string, status: InventoryStatus) => void;
let onPeerConnected: (count: number) => void;

// Initialize P2P
export const initP2P = (
  callbacks: {
    getItems: () => InventoryItem[];
    getStatus: (date: string) => InventoryStatus;
    onItems: (items: InventoryItem[]) => void;
    onStatus: (date: string, status: InventoryStatus) => void;
    onPeerCount: (count: number) => void;
  }
): string => { // Returns the Host ID
  
  getCurrentItems = callbacks.getItems;
  getCurrentStatus = callbacks.getStatus;
  onItemsReceived = callbacks.onItems;
  onStatusReceived = callbacks.onStatus;
  onPeerConnected = callbacks.onPeerCount;

  // 1. Determine Identity
  const urlParams = new URLSearchParams(window.location.search);
  const hostId = urlParams.get('host');
  
  // If I am the guest, I connect to hostId. If I am the host, I use my stored ID or generate one.
  // We use a persistent ID for the Host so the link doesn't expire on reload.
  let myId = localStorage.getItem('market_inventory_peer_id');
  if (!myId) {
    myId = uuidv4().substring(0, 8); // Short ID for cleaner URLs
    localStorage.setItem('market_inventory_peer_id', myId);
  }

  // If URL has a host that is NOT me, I am a guest.
  const isGuest = hostId && hostId !== myId;

  // 2. Create Peer
  peer = new Peer(myId, {
    debug: 1
  });

  peer.on('open', (id) => {
    console.log('My peer ID is: ' + id);
    
    // If Guest, connect to Host
    if (isGuest) {
      connectToHost(hostId!);
    }
  });

  peer.on('connection', (conn) => {
    console.log('Incoming connection from:', conn.peer);
    setupConnection(conn);
  });

  peer.on('error', (err) => {
    console.error('PeerJS Error:', err);
  });

  // Return the ID that others should connect to (if I am host, return mine. If guest, return host's)
  return isGuest ? hostId! : myId;
};

const connectToHost = (hostId: string) => {
  if (!peer) return;
  const conn = peer.connect(hostId, { reliable: true });
  hostConnection = conn;
  
  conn.on('open', () => {
    console.log("Connected to Host");
    setupConnection(conn);
    // Request initial data
    sendMessage(conn, 'SYNC_REQ', {});
  });
  
  conn.on('error', (err) => console.error("Connection Error", err));
};

const setupConnection = (conn: DataConnection) => {
  connections.push(conn);
  updateConnectionCount();

  conn.on('data', (data: any) => {
    handleMessage(data as P2PMessage, conn);
  });

  conn.on('close', () => {
    connections = connections.filter(c => c !== conn);
    if (hostConnection === conn) hostConnection = null;
    updateConnectionCount();
  });
};

const updateConnectionCount = () => {
  if (onPeerConnected) onPeerConnected(connections.length);
};

const handleMessage = (msg: P2PMessage, sender: DataConnection) => {
  // console.log("Received Message", msg.type);

  switch (msg.type) {
    case 'SYNC_REQ':
      // Peer requested data. Send everything.
      const allItems = getCurrentItems();
      sendMessage(sender, 'SYNC_RESP', allItems);
      // Also send status for today (simplified) or all? 
      // For now, let's just sync items. Status syncs on demand or change.
      break;

    case 'SYNC_RESP':
    case 'UPDATE_ITEMS':
      // Received new items.
      // Merge strategy: Overwrite local state with received state for simplicity in this app.
      // In a real app, we'd merge by timestamp.
      if (Array.isArray(msg.payload)) {
        onItemsReceived(msg.payload);
        
        // If I am Host, relay this update to other guests (excluding sender)
        if (!hostConnection) {
          broadcast(msg.type, msg.payload, sender);
        }
      }
      break;

    case 'UPDATE_STATUS':
      // Payload: { date: string, status: InventoryStatus }
      if (msg.payload && msg.payload.date && msg.payload.status) {
        onStatusReceived(msg.payload.date, msg.payload.status);
        
        // Relay if Host
        if (!hostConnection) {
          broadcast(msg.type, msg.payload, sender);
        }
      }
      break;
  }
};

const sendMessage = (conn: DataConnection, type: MessageType, payload: any) => {
  conn.send({ type, payload });
};

// Broadcast to all connected peers
const broadcast = (type: MessageType, payload: any, excludeConn?: DataConnection) => {
  connections.forEach(conn => {
    if (conn !== excludeConn && conn.open) {
      sendMessage(conn, type, payload);
    }
  });
};

// --- Public API called by App ---

export const broadcastItemsUpdate = (items: InventoryItem[]) => {
  // Send to all connections (Host -> Guests OR Guest -> Host)
  broadcast('UPDATE_ITEMS', items);
};

export const broadcastStatusUpdate = (date: string, status: InventoryStatus) => {
  broadcast('UPDATE_STATUS', { date, status });
};

export const getShareLink = () => {
  if (!peer) return window.location.href;
  const url = new URL(window.location.href);
  
  // If I am guest, share the Host ID. If I am Host, share my ID.
  const shareId = hostConnection ? hostConnection.peer : peer.id;
  
  url.searchParams.set('host', shareId);
  return url.toString();
};

export const isOnline = () => {
    return connections.length > 0;
};
