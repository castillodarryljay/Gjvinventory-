
import React, { useState, useMemo, useEffect } from 'react';
import { 
    SALES_ROWS_VANILLA, SALES_ROWS_ALACARTE, SALES_ROWS_FDS, 
    SALES_ROWS_COMBO, SALES_ROWS_BURGER_FOOTLONG, SALES_ROWS_SHAKES, 
    SALES_ROWS_ICECREAM, SalesRowConfig 
} from '../constants';
import { InventoryItem, Transaction, TransactionItem } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { ShoppingCart, Trash2, Plus, Minus, ArrowLeft, Save, X, Check, History, Clock, Ban, List, Hourglass, ArrowRightCircle, ChevronRight, Utensils, RotateCcw } from 'lucide-react';
import { format } from 'date-fns';

interface POSViewProps {
    dateStr: string;
    items: InventoryItem[]; // Current daily items to check current stock/sales
    onUpdateItem: (item: InventoryItem) => void;
    onCancelTransaction: (transaction: Transaction) => void;
    onExit: () => void;
}

// Helper to flatten the config into sellable products
interface Product {
    id: string;
    name: string; // Base name
    variant: string; // Small, Medium, Large, etc.
    fullName: string; // "Burger - Small"
    price: number;
    category: string;
}

const DEFAULT_ADDONS: Record<string, number> = {
    'Coleslaw': 5, 'Egg': 15, 'Cheese': 5, 'Patties': 10, 'Ham': 10
};

const SHAKE_FLAVORS = ['MANGO PLAIN', 'COFFEE'];
const SPL_SHAKE_FLAVORS = ['MANGO GRAHAM', 'MANGO STRAWBERRY', 'MANGO BLUEBERRY'];

export const POSView: React.FC<POSViewProps> = ({ dateStr, items, onUpdateItem, onCancelTransaction, onExit }) => {
    const [cart, setCart] = useState<Record<string, { product: Product, qty: number }>>({});
    const [selectedCategory, setSelectedCategory] = useState<string>('BURGER');
    const [isCheckingOut, setIsCheckingOut] = useState(false);
    
    // View State: 'catalog' (default), 'cart' (mobile only), 'transactions' (history)
    const [activeView, setActiveView] = useState<'catalog' | 'cart' | 'transactions'>('catalog');
    
    // Flavor Modal State
    const [isFlavorModalOpen, setIsFlavorModalOpen] = useState(false);
    const [pendingProduct, setPendingProduct] = useState<Product | null>(null);

    // History State
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    
    // Queue State (Still a modal as it's a temporary action)
    const [queuedOrders, setQueuedOrders] = useState<Transaction[]>([]);
    const [isQueueOpen, setIsQueueOpen] = useState(false);

    // --- PRODUCT GENERATION ---
    const products = useMemo(() => {
        const list: Product[] = [];
        
        const processRows = (rows: SalesRowConfig[], cat: string) => {
            rows.forEach(row => {
                if (row.hasSmall !== false && row.prices.small) {
                    list.push({ id: `${row.name}-S`, name: row.name, variant: 'Small', fullName: `${row.name} - Small`, price: row.prices.small, category: cat });
                }
                if (row.hasMedium !== false && row.prices.medium) {
                    list.push({ id: `${row.name}-M`, name: row.name, variant: 'Medium', fullName: `${row.name} - Medium`, price: row.prices.medium, category: cat });
                }
                if (row.hasLarge !== false && row.prices.large) {
                    list.push({ id: `${row.name}-L`, name: row.name, variant: 'Large', fullName: `${row.name} - Large`, price: row.prices.large, category: cat });
                }
                if (row.hasXL && row.prices.xl) {
                    list.push({ id: `${row.name}-XL`, name: row.name, variant: 'XL', fullName: `${row.name} - XL`, price: row.prices.xl, category: cat });
                }
            });
        };

        processRows(SALES_ROWS_BURGER_FOOTLONG, 'BURGER');
        processRows(SALES_ROWS_COMBO, 'COMBO');
        processRows(SALES_ROWS_FDS, 'FDS');
        processRows(SALES_ROWS_ALACARTE, 'SNACKS');
        processRows(SALES_ROWS_SHAKES, 'SHAKES');
        processRows(SALES_ROWS_ICECREAM, 'MANGO/CONE');
        processRows(SALES_ROWS_VANILLA, 'VANILLA');

        Object.entries(DEFAULT_ADDONS).forEach(([name, price]) => {
             list.push({ 
                 id: `ADDON-${name}`, 
                 name: name, 
                 variant: 'Add-on', 
                 fullName: `ADDON: ${name}`, 
                 price: price, 
                 category: 'ADD-ONS' 
            });
        });

        return list;
    }, []);

    const loadData = () => {
        try {
            const storedHistory = localStorage.getItem(`pos_history_${dateStr}`);
            if (storedHistory) setTransactions(JSON.parse(storedHistory));

            const storedQueue = localStorage.getItem(`pos_queue_${dateStr}`);
            if (storedQueue) setQueuedOrders(JSON.parse(storedQueue));
        } catch (e) {
            console.error("Failed to load POS data", e);
        }
    };

    // --- EFFECT: Load Data ---
    useEffect(() => {
        loadData();
    }, [dateStr]);

    const saveHistory = (newHistory: Transaction[]) => {
        setTransactions(newHistory);
        localStorage.setItem(`pos_history_${dateStr}`, JSON.stringify(newHistory));
    };

    const saveQueue = (newQueue: Transaction[]) => {
        setQueuedOrders(newQueue);
        localStorage.setItem(`pos_queue_${dateStr}`, JSON.stringify(newQueue));
    };

    const getNextOrderNumber = () => {
        // Calculate the next order number based on the highest existing number in transactions and queue
        const allTx = [...transactions, ...queuedOrders];
        if (allTx.length === 0) return 1;
        
        const maxNum = allTx.reduce((max, tx) => Math.max(max, tx.orderNumber || 0), 0);
        return maxNum + 1;
    };

    const processSale = (txItems: TransactionItem[], total: number): Transaction => {
        txItems.forEach((txItem) => {
            // Inventory Mapping Logic
            let targetInventoryName = txItem.fullName;
            if (txItem.name === 'SHAKE' || txItem.name === 'SPL SHAKE' || txItem.name === 'ICE CREAM') {
                 targetInventoryName = txItem.fullName.replace(/\s\(.*\)$/, '');
            }

            const existingItem = items.find(i => 
                i.category === 'SALES' && 
                i.itemName === targetInventoryName
            );
            
            const isAddon = txItem.fullName.startsWith('ADDON:');
            const currentQty = existingItem ? existingItem.quantity : 0;
            const newQty = currentQty + txItem.qty;

            const newItem: InventoryItem = existingItem ? {
                ...existingItem,
                quantity: newQty,
                timestamp: Date.now()
            } : {
                id: uuidv4(),
                date: dateStr,
                category: 'SALES',
                itemName: targetInventoryName,
                quantity: newQty,
                beginning: isAddon ? txItem.price : 0, 
                unit: 'dynamic',
                timestamp: Date.now()
            };
            onUpdateItem(newItem);
        });

        const newTransaction: Transaction = {
            id: uuidv4(),
            orderNumber: getNextOrderNumber(),
            timestamp: Date.now(),
            items: txItems,
            total: total,
            isVoided: false
        };
        saveHistory([newTransaction, ...transactions]);
        return newTransaction;
    };

    const handleDirectCheckout = () => {
        if (cartCount === 0) return;
        setIsCheckingOut(true);

        const txItems: TransactionItem[] = Object.values(cart).map((item: { product: Product, qty: number }) => ({
            name: item.product.name,
            variant: item.product.variant,
            fullName: item.product.fullName,
            qty: item.qty,
            price: item.product.price
        }));

        processSale(txItems, cartTotal);

        setTimeout(() => {
            setCart({});
            setIsCheckingOut(false);
            setActiveView('catalog');
            if (navigator.vibrate) navigator.vibrate(200);
        }, 300);
    };

    const handleQueueOrder = () => {
        if (cartCount === 0) return;

        const txItems: TransactionItem[] = Object.values(cart).map((item: { product: Product, qty: number }) => ({
            name: item.product.name,
            variant: item.product.variant,
            fullName: item.product.fullName,
            qty: item.qty,
            price: item.product.price
        }));

        const queuedTx: Transaction = {
            id: uuidv4(),
            orderNumber: getNextOrderNumber(),
            timestamp: Date.now(),
            items: txItems,
            total: cartTotal
        };

        saveQueue([queuedTx, ...queuedOrders]);
        setCart({});
        setActiveView('catalog');
        if (navigator.vibrate) navigator.vibrate([50, 50]);
    };

    const handleLoadFromQueue = (tx: Transaction) => {
        if (cartCount > 0) {
            if (!window.confirm("Cart is not empty. Replace it?")) return;
        }

        const newCart: Record<string, { product: Product, qty: number }> = {};
        tx.items.forEach(item => {
             const baseProduct = products.find(p => 
                 p.name === item.name && (item.fullName.startsWith(p.fullName))
             ) || products.find(p => p.fullName === item.fullName);

             const product = baseProduct ? {
                 ...baseProduct,
                 variant: item.variant,
                 fullName: item.fullName
             } : {
                 id: item.fullName,
                 name: item.name,
                 variant: item.variant,
                 fullName: item.fullName,
                 price: item.price,
                 category: products.find(p => p.name === item.name)?.category || 'UNKNOWN'
             };
             
             newCart[item.fullName] = { product, qty: item.qty };
        });

        setCart(newCart);
        saveQueue(queuedOrders.filter(q => q.id !== tx.id));
        setIsQueueOpen(false);
        setActiveView('cart');
        if (navigator.vibrate) navigator.vibrate(100);
    };

    const handleDeleteFromQueue = (id: string) => {
        if (window.confirm("Remove from queue?")) {
            saveQueue(queuedOrders.filter(q => q.id !== id));
        }
    };

    // VOID LOGIC: Visual Only Toggle (Does NOT call onCancelTransaction)
    const handleVoidOrder = (e: React.MouseEvent, txId: string) => {
        e.preventDefault();
        e.stopPropagation();
        
        const updatedHistory = transactions.map(t => 
            t.id === txId ? { ...t, isVoided: !t.isVoided } : t
        );
        saveHistory(updatedHistory);
    };

    const categories = ['BURGER', 'COMBO', 'FDS', 'SNACKS', 'SHAKES', 'MANGO/CONE', 'VANILLA', 'ADD-ONS'];

    // --- CART ACTIONS ---
    const addToCart = (product: Product, flavor?: string) => {
        const cartProduct = flavor ? {
            ...product,
            variant: `${product.variant} (${flavor})`,
            fullName: `${product.fullName} (${flavor})`
        } : product;

        setCart(prev => {
            const current = prev[cartProduct.fullName] || { product: cartProduct, qty: 0 };
            return { ...prev, [cartProduct.fullName]: { ...current, qty: current.qty + 1 } };
        });
        if (navigator.vibrate) navigator.vibrate(50);
    };

    const handleProductClick = (product: Product) => {
        if (product.name === 'SHAKE' || product.name === 'SPL SHAKE' || product.name === 'ICE CREAM') {
            setPendingProduct(product);
            setIsFlavorModalOpen(true);
        } else {
            addToCart(product);
        }
    };

    const handleFlavorSelect = (flavor: string) => {
        if (pendingProduct) {
            addToCart(pendingProduct, flavor);
            setIsFlavorModalOpen(false);
            setPendingProduct(null);
        }
    };

    const updateQty = (key: string, delta: number) => {
        setCart(prev => {
            const current = prev[key];
            if (!current) return prev;
            const newQty = current.qty + delta;
            if (newQty <= 0) {
                const next = { ...prev };
                delete next[key];
                return next;
            }
            return { ...prev, [key]: { ...current, qty: newQty } };
        });
    };

    const clearCart = () => setCart({});

    const cartValues = Object.values(cart) as { product: Product, qty: number }[];
    const cartTotal = cartValues.reduce((sum, item) => sum + (item.qty * item.product.price), 0);
    const cartCount = cartValues.reduce((sum, item) => sum + item.qty, 0);

    return (
        <div className="flex flex-col h-full bg-slate-100 absolute inset-0 z-50">
            {/* TOP BAR */}
            <div className="bg-slate-900 text-white p-3 flex justify-between items-center shadow-md shrink-0">
                <div className="flex items-center gap-2">
                    <button 
                        onClick={activeView !== 'catalog' ? () => setActiveView('catalog') : onExit} 
                        className="flex items-center gap-1 text-slate-300 hover:text-white px-2 py-1 rounded-lg hover:bg-slate-800"
                    >
                        <ArrowLeft className="w-5 h-5" />
                        <span className="text-xs font-bold uppercase hidden sm:inline">{activeView !== 'catalog' ? 'Items' : 'Back'}</span>
                    </button>
                </div>
                
                <div className="text-center">
                    <h2 className="font-black text-sm sm:text-lg tracking-tight">POS TERMINAL</h2>
                    <p className="text-[9px] text-slate-400 font-mono leading-tight">{dateStr}</p>
                </div>

                <div className="flex items-center gap-1 sm:gap-2">
                     <button 
                        onClick={() => setIsQueueOpen(true)}
                        className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-amber-400 p-2 rounded-lg transition-colors border border-slate-700 relative"
                    >
                        <List className="w-4 h-4" />
                        {queuedOrders.length > 0 && (
                            <span className="absolute -top-1 -right-1 bg-amber-500 text-slate-900 text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                                {queuedOrders.length}
                            </span>
                        )}
                    </button>
                     <button 
                        onClick={() => setActiveView('transactions')}
                        className={`flex items-center gap-2 p-2 rounded-lg transition-colors border ${
                            activeView === 'transactions' 
                            ? 'bg-indigo-600 border-indigo-500 text-white' 
                            : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                        }`}
                    >
                        <History className="w-4 h-4" />
                    </button>
                </div>
            </div>

            <div className="flex-1 flex overflow-hidden relative">
                
                {/* VIEW SWITCHER */}
                {activeView === 'transactions' ? (
                    // --- TRANSACTION HISTORY VIEW (Full Page) ---
                    <div className="flex-1 bg-slate-100 p-4 overflow-y-auto custom-scrollbar">
                        <div className="max-w-2xl mx-auto w-full">
                            <h3 className="font-black text-xl text-slate-800 mb-6 flex items-center gap-3 sticky top-0 bg-slate-100 py-2 z-10">
                                <div className="p-3 bg-indigo-100 rounded-xl text-indigo-600 shadow-sm">
                                    <History className="w-6 h-6" />
                                </div>
                                Transaction History
                            </h3>
                            
                            <div className="space-y-4 pb-12">
                                {transactions.length === 0 ? (
                                    <div className="text-center py-12 text-slate-400 bg-white rounded-2xl border-2 border-dashed border-slate-200">
                                        No transactions recorded today.
                                    </div>
                                ) : (
                                    transactions.map(tx => (
                                        <div key={tx.id} className={`p-4 rounded-xl border shadow-sm relative overflow-hidden transition-all ${
                                            tx.isVoided 
                                            ? 'bg-red-50 border-red-200' 
                                            : 'bg-white border-slate-200'
                                        }`}>
                                            <div className="flex justify-between items-start mb-3 pb-3 border-b border-slate-200/50">
                                                <div className="flex items-center gap-3">
                                                    {/* Order Number Badge */}
                                                    <div className="bg-slate-800 text-white font-black text-lg w-10 h-10 rounded-lg flex items-center justify-center shadow-sm">
                                                        #{tx.orderNumber || '?'}
                                                    </div>
                                                    <div>
                                                        <span className="text-[10px] font-bold text-slate-400 block mb-0.5">ID: {tx.id.slice(0,8)}</span>
                                                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                                                            <Clock className="w-3.5 h-3.5" />
                                                            {format(tx.timestamp, 'hh:mm a')}
                                                        </span>
                                                    </div>
                                                </div>
                                                <span className={`text-xl font-black ${tx.isVoided ? 'text-red-600 line-through decoration-2' : 'text-emerald-600'}`}>
                                                    ₱{tx.total.toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="space-y-1.5 mb-4">
                                                {tx.items.map((item, idx) => (
                                                    <div key={idx} className="flex justify-between text-sm text-slate-700">
                                                        <span>{item.qty}x {item.name} <span className="text-slate-400 font-normal">({item.variant})</span></span>
                                                        <span className="font-medium">₱{(item.price * item.qty).toLocaleString()}</span>
                                                    </div>
                                                ))}
                                            </div>
                                            
                                            <button 
                                                onClick={(e) => handleVoidOrder(e, tx.id)}
                                                className={`w-full border text-sm font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.98] cursor-pointer ${
                                                    tx.isVoided
                                                    ? 'bg-slate-800 text-white border-slate-700 hover:bg-slate-700'
                                                    : 'bg-white text-red-600 border-red-100 hover:bg-red-50 hover:border-red-200'
                                                }`}
                                            >
                                                {tx.isVoided ? (
                                                    <>
                                                        <RotateCcw className="w-4 h-4" />
                                                        UNVOID ORDER
                                                    </>
                                                ) : (
                                                    <>
                                                        <Ban className="w-4 h-4" />
                                                        VOID ORDER
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    // --- CATALOG & CART SPLIT VIEW ---
                    <>
                        {/* LEFT: PRODUCTS GRID (Catalog) */}
                        <div className={`flex-1 flex flex-col min-w-0 ${activeView === 'cart' ? 'hidden md:flex' : 'flex'}`}>
                            {/* Category Tabs */}
                            <div className="flex overflow-x-auto p-2 bg-white border-b border-slate-200 gap-2 shrink-0 custom-scrollbar">
                                {categories.map(cat => (
                                    <button
                                        key={cat}
                                        onClick={() => setSelectedCategory(cat)}
                                        className={`px-4 py-3 rounded-xl font-bold text-xs whitespace-nowrap transition-all ${
                                            selectedCategory === cat 
                                            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' 
                                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                        }`}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>

                            {/* Product Grid */}
                            <div className="flex-1 overflow-y-auto p-3 bg-slate-100 pb-24 md:pb-3">
                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                                    {products.filter(p => p.category === selectedCategory).map(product => (
                                        <button
                                            key={product.id}
                                            onClick={() => handleProductClick(product)}
                                            className="bg-white p-3 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between items-start h-24 active:scale-95 transition-transform hover:border-indigo-300 group"
                                        >
                                            <div className="font-bold text-slate-800 text-left text-[13px] leading-tight group-hover:text-indigo-700 line-clamp-2">
                                                {product.name}
                                            </div>
                                            <div className="w-full flex justify-between items-end mt-1">
                                                <span className="text-[10px] font-semibold text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded uppercase">
                                                    {product.variant}
                                                </span>
                                                <span className="font-black text-indigo-600 text-lg">
                                                    {product.price}
                                                </span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* RIGHT: CART (Checkout) */}
                        <div className={`
                            ${activeView === 'cart' ? 'flex' : 'hidden md:flex'}
                            absolute inset-0 md:relative md:inset-auto md:w-[350px] 
                            bg-white border-l border-slate-200 flex-col shadow-xl z-20 shrink-0
                        `}>
                            <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                                <div className="flex items-center gap-2">
                                    <ShoppingCart className="w-5 h-5 text-indigo-600" />
                                    <span className="font-black text-slate-800 uppercase tracking-tight">Checkout</span>
                                </div>
                                <button 
                                    onClick={clearCart} 
                                    disabled={cartCount === 0}
                                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors disabled:opacity-30"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                                {cartCount === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-slate-300 space-y-2">
                                        <ShoppingCart className="w-12 h-12 opacity-20" />
                                        <p className="text-sm font-medium">Cart is empty</p>
                                        <button 
                                            onClick={() => setActiveView('catalog')}
                                            className="md:hidden text-indigo-600 font-bold text-xs underline"
                                        >
                                            Go back to items
                                        </button>
                                    </div>
                                ) : (
                                    Object.entries(cart).map(([key, item]) => {
                                        const { product, qty } = item as { product: Product, qty: number };
                                        return (
                                        <div key={key} className="flex items-center justify-between bg-white border border-slate-100 p-2 rounded-xl shadow-sm">
                                            <div className="flex-1 min-w-0 pr-2">
                                                <div className="font-bold text-slate-800 text-sm truncate">{product.name}</div>
                                                <div className="text-xs text-slate-500">₱{product.price} • {product.variant}</div>
                                            </div>
                                            
                                            <div className="flex items-center gap-3 bg-slate-100 rounded-lg p-1">
                                                <button 
                                                    onClick={() => updateQty(key, -1)}
                                                    className="w-8 h-8 flex items-center justify-center bg-white rounded shadow-sm text-slate-600 active:scale-90 transition-transform"
                                                >
                                                    <Minus className="w-4 h-4" />
                                                </button>
                                                <span className="font-bold text-slate-800 w-5 text-center text-sm">{qty}</span>
                                                <button 
                                                    onClick={() => updateQty(key, 1)}
                                                    className="w-8 h-8 flex items-center justify-center bg-indigo-600 text-white rounded shadow-sm shadow-indigo-200 active:scale-90 transition-transform"
                                                >
                                                    <Plus className="w-4 h-4" />
                                                </button>
                                            </div>
                                            
                                            <div className="w-16 text-right font-black text-slate-800 text-sm pl-2">
                                                ₱{product.price * qty}
                                            </div>
                                        </div>
                                    )})
                                )}
                            </div>

                            <div className="p-4 border-t border-slate-200 bg-slate-50 shrink-0">
                                <div className="flex justify-between items-center mb-4 px-1">
                                    <span className="text-slate-500 font-bold text-xs uppercase">Order Total</span>
                                    <span className="text-2xl font-black text-slate-900">₱{cartTotal.toLocaleString()}</span>
                                </div>
                                
                                <div className="flex gap-2">
                                    <button
                                        onClick={handleQueueOrder}
                                        disabled={cartCount === 0 || isCheckingOut}
                                        className={`flex-1 py-4 rounded-xl font-bold text-amber-900 text-xs flex flex-col items-center justify-center gap-0.5 shadow-lg transition-all active:scale-[0.98] ${
                                            cartCount === 0 ? 'bg-slate-300 cursor-not-allowed text-white' : 
                                            'bg-amber-400 hover:bg-amber-500 shadow-amber-200'
                                        }`}
                                    >
                                        <Hourglass className="w-5 h-5" />
                                        QUEUE
                                    </button>

                                    <button
                                        onClick={handleDirectCheckout}
                                        disabled={cartCount === 0 || isCheckingOut}
                                        className={`flex-1 py-4 rounded-xl font-bold text-white text-lg flex items-center justify-center gap-2 shadow-lg transition-all active:scale-[0.98] ${
                                            cartCount === 0 ? 'bg-slate-300 cursor-not-allowed' : 
                                            isCheckingOut ? 'bg-green-600' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
                                        }`}
                                    >
                                        {isCheckingOut ? (
                                            <>
                                                <Check className="w-6 h-6 animate-bounce" />
                                                DONE!
                                            </>
                                        ) : (
                                            <>
                                                <Save className="w-5 h-5" />
                                                DONE
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* MOBILE FLOATING CART SUMMARY (Only visible in Catalog view) */}
                        {activeView === 'catalog' && cartCount > 0 && (
                            <div className="md:hidden fixed bottom-4 left-4 right-4 z-30 animate-in slide-in-from-bottom-4">
                                <button 
                                    onClick={() => setActiveView('cart')}
                                    className="w-full bg-slate-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between border border-slate-700"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="bg-indigo-600 p-2 rounded-xl relative">
                                            <ShoppingCart className="w-5 h-5" />
                                            <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-slate-900">
                                                {cartCount}
                                            </span>
                                        </div>
                                        <div className="text-left">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase leading-none mb-1">View Order</p>
                                            <p className="font-black text-lg leading-none">₱{cartTotal.toLocaleString()}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 font-bold text-indigo-400">
                                        <span>CHECKOUT</span>
                                        <ChevronRight className="w-5 h-5" />
                                    </div>
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* FLAVOR SELECTION MODAL */}
            {isFlavorModalOpen && pendingProduct && (
                <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl flex flex-col animate-in zoom-in-95 duration-200 overflow-hidden">
                        <div className="p-4 bg-gradient-to-r from-pink-500 to-rose-500 text-white text-center shrink-0">
                            <h3 className="font-black text-lg uppercase tracking-wider flex items-center justify-center gap-2">
                                <Utensils className="w-5 h-5" />
                                Select Flavor
                            </h3>
                            <p className="text-pink-100 text-xs font-medium mt-1">
                                {pendingProduct.variant} • ₱{pendingProduct.price}
                            </p>
                        </div>
                        <div className="p-4 grid gap-3">
                            {(pendingProduct.name === 'SHAKE' ? SHAKE_FLAVORS : SPL_SHAKE_FLAVORS).map(flavor => (
                                <button
                                    key={flavor}
                                    onClick={() => handleFlavorSelect(flavor)}
                                    className="p-4 rounded-xl border-2 border-slate-100 hover:border-pink-500 hover:bg-pink-50 text-slate-700 hover:text-pink-700 font-bold text-lg transition-all active:scale-95 text-center uppercase"
                                >
                                    {flavor}
                                </button>
                            ))}
                        </div>
                        <div className="p-4 border-t border-slate-100 bg-slate-50">
                            <button 
                                onClick={() => { setIsFlavorModalOpen(false); setPendingProduct(null); }}
                                className="w-full py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-200 transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* QUEUED ORDERS MODAL */}
            {isQueueOpen && (
                <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl flex flex-col max-h-[80vh] animate-in zoom-in-95 duration-200">
                        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-amber-50 rounded-t-2xl">
                            <h3 className="font-bold text-lg text-amber-900 flex items-center gap-2">
                                <Hourglass className="w-5 h-5" />
                                Queue
                            </h3>
                            <button onClick={() => setIsQueueOpen(false)} className="p-2 hover:bg-slate-200 rounded-full">
                                <X className="w-5 h-5 text-slate-500" />
                            </button>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-100">
                            {queuedOrders.length === 0 ? (
                                <div className="text-center py-8 text-slate-400">No orders in queue.</div>
                            ) : (
                                queuedOrders.map(tx => (
                                    <div key={tx.id} className="bg-white p-3 rounded-xl border-l-4 border-amber-400 shadow-sm">
                                        <div className="flex justify-between items-start mb-2 pb-2 border-b border-slate-100">
                                            <div className="flex items-center gap-2">
                                                <div className="bg-amber-100 text-amber-800 font-black text-sm w-7 h-7 rounded flex items-center justify-center">
                                                    #{tx.orderNumber || '?'}
                                                </div>
                                                <div>
                                                    <span className="text-[10px] font-bold text-slate-400 block mb-0.5">#{tx.id.slice(0,6)}</span>
                                                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                                                        <Clock className="w-3.5 h-3.5" />
                                                        {format(tx.timestamp, 'hh:mm a')}
                                                    </span>
                                                </div>
                                            </div>
                                            <span className="text-lg font-black text-amber-600">₱{tx.total.toLocaleString()}</span>
                                        </div>
                                        <div className="space-y-1 mb-3">
                                            {tx.items.map((item, idx) => (
                                                <div key={idx} className="flex justify-between text-xs text-slate-600">
                                                    <span>{item.qty}x {item.name} <span className="text-slate-500 font-medium">({item.variant})</span></span>
                                                    <span className="font-medium text-slate-400">₱{(item.price * item.qty).toLocaleString()}</span>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="flex gap-2">
                                            {/* REMOVE BUTTON REMOVED AS REQUESTED */}
                                            <button 
                                                onClick={() => handleLoadFromQueue(tx)}
                                                className="w-full bg-indigo-600 text-white text-xs font-bold py-3 rounded-lg shadow-sm"
                                            >
                                                LOAD TO CART
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
