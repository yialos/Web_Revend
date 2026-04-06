import React, { createContext, useContext, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  User as FirebaseUser 
} from 'firebase/auth';
import { 
  collection, 
  doc, 
  onSnapshot, 
  setDoc, 
  getDoc, 
  query, 
  where, 
  orderBy, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  Timestamp
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { UserProfile, Product, Category, Order, CartItem, UserRole } from './types';
import { Language, translations } from './i18n';
import { 
  ShoppingCart, 
  User as UserIcon, 
  Search, 
  Package, 
  LayoutDashboard, 
  LogOut, 
  Plus, 
  Trash2, 
  Star, 
  ChevronRight,
  Menu,
  X,
  Store,
  ShieldCheck,
  ArrowLeft,
  CreditCard,
  Truck,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Contexts ---
interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  total: number;
}

const CartContext = createContext<CartContextType | null>(null);

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};

const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>([]);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, cartQuantity: item.cartQuantity + 1 } : item);
      }
      return [...prev, { ...product, cartQuantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const clearCart = () => setCart([]);

  const total = cart.reduce((sum, item) => sum + (item.price * item.cartQuantity), 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, clearCart, total }}>
      {children}
    </CartContext.Provider>
  );
};

// --- Language Context ---
interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: keyof typeof translations.en) => string;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export const useTranslation = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useTranslation must be used within LanguageProvider');
  return context;
};

const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('vi');

  const t = (key: keyof typeof translations.en) => {
    return translations[language][key] || translations.en[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

interface AuthContextType {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

// --- Components ---

const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          setProfile(userDoc.data() as UserProfile);
        } else {
          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName,
            email: firebaseUser.email,
            photoURL: firebaseUser.photoURL,
            role: 'buyer',
            createdAt: new Date().toISOString(),
          };
          await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);
          setProfile(newProfile);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
  }, []);

  const login = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// --- UI Components ---

const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' }>(
  ({ className, variant = 'primary', ...props }, ref) => {
    const variants = {
      primary: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm',
      secondary: 'bg-zinc-900 text-white hover:bg-zinc-800 shadow-sm',
      outline: 'border border-zinc-200 bg-transparent hover:bg-zinc-50 text-zinc-900',
      ghost: 'bg-transparent hover:bg-zinc-100 text-zinc-600',
      danger: 'bg-red-500 text-white hover:bg-red-600 shadow-sm',
    };
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-medium transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none',
          variants[variant],
          className
        )}
        {...props}
      />
    );
  }
);

const Card = ({ children, className }: { children: React.ReactNode; className?: string; key?: React.Key }) => (
  <div className={cn('bg-white border border-zinc-100 rounded-2xl shadow-sm overflow-hidden', className)}>
    {children}
  </div>
);

// --- Pages ---

const Home = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const unsubscribeProducts = onSnapshot(q, (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'products'));

    const unsubscribeCategories = onSnapshot(collection(db, 'categories'), (snapshot) => {
      setCategories(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category)));
    });

    return () => {
      unsubscribeProducts();
      unsubscribeCategories();
    };
  }, []);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative h-[400px] rounded-3xl overflow-hidden bg-zinc-900 flex items-center px-8 md:px-16">
        <div className="absolute inset-0 opacity-40">
          <img 
            src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=1920" 
            alt="Hero" 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="relative z-10 max-w-2xl space-y-6">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-7xl font-bold text-white tracking-tight"
          >
            {t('heroTitle')} <br/><span className="text-emerald-400 italic serif">{t('heroSubtitle')}</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-zinc-300 text-lg max-w-md"
          >
            {t('heroDesc')}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Button className="px-8 py-4 text-lg">{t('shopNow')}</Button>
          </motion.div>
        </div>
      </section>

      {/* Categories */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold tracking-tight">{t('categories')}</h2>
          <Link to="/categories" className="text-emerald-600 text-sm font-medium flex items-center hover:underline">
            {t('viewAll')} <ChevronRight size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {categories.map((cat) => (
            <Link key={cat.id} to={`/search?category=${cat.id}`}>
              <Card className="p-6 flex flex-col items-center justify-center gap-3 hover:border-emerald-200 transition-colors group">
                <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 group-hover:bg-emerald-100 transition-colors">
                  <Store size={24} />
                </div>
                <span className="font-medium text-zinc-900">{cat.name}</span>
              </Card>
            </Link>
          ))}
          {categories.length === 0 && !loading && (
             <div className="col-span-full text-center py-12 text-zinc-400">No categories found.</div>
          )}
        </div>
      </section>

      {/* Featured Products */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold tracking-tight">{t('featuredProducts')}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
          {loading && Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="animate-pulse space-y-4">
              <div className="aspect-square bg-zinc-100 rounded-2xl" />
              <div className="h-4 bg-zinc-100 rounded w-3/4" />
              <div className="h-4 bg-zinc-100 rounded w-1/2" />
            </div>
          ))}
          {!loading && products.length === 0 && (
            <div className="col-span-full text-center py-24 text-zinc-400">
              <Package size={48} className="mx-auto mb-4 opacity-20" />
              <p>{t('noProducts')}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

const ProductCard = ({ product }: { product: Product; key?: React.Key }) => {
  return (
    <Link to={`/product/${product.id}`}>
      <motion.div 
        whileHover={{ y: -4 }}
        className="group cursor-pointer"
      >
        <Card className="aspect-square relative mb-3">
          <img 
            src={product.images[0] || 'https://picsum.photos/seed/product/400/400'} 
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            referrerPolicy="no-referrer"
          />
          <div className="absolute top-3 right-3">
            <button className="w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center text-zinc-900 hover:bg-white transition-colors">
              <Plus size={18} />
            </button>
          </div>
        </Card>
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-zinc-900 truncate pr-4">{product.name}</h3>
            <div className="flex items-center text-amber-500 text-xs font-medium">
              <Star size={12} fill="currentColor" className="mr-1" />
              {product.rating || 0}
            </div>
          </div>
          <p className="text-zinc-500 text-sm line-clamp-1">{product.description}</p>
          <p className="text-emerald-600 font-bold">${product.price.toLocaleString()}</p>
        </div>
      </motion.div>
    </Link>
  );
};

const ProductDetail = () => {
  const { id } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const { profile } = useAuth();
  const { addToCart } = useCart();
  const { t } = useTranslation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;
    const unsubscribe = onSnapshot(doc(db, 'products', id), (doc) => {
      if (doc.exists()) {
        setProduct({ id: doc.id, ...doc.data() } as Product);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [id]);

  if (loading) return <div className="py-24 text-center">{t('shop')}...</div>;
  if (!product) return <div className="py-24 text-center">{t('noResults')}...</div>;

  return (
    <div className="max-w-6xl mx-auto py-8 space-y-12">
      <button onClick={() => navigate(-1)} className="flex items-center text-zinc-500 hover:text-zinc-900 transition-colors">
        <ArrowLeft size={20} className="mr-2" /> {t('back')}
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        <div className="space-y-4">
          <Card className="aspect-square">
            <img 
              src={product.images[0] || 'https://picsum.photos/seed/product/800/800'} 
              alt={product.name}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </Card>
          <div className="grid grid-cols-4 gap-4">
            {product.images.slice(1).map((img, i) => (
              <Card key={i} className="aspect-square">
                <img src={img} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </Card>
            ))}
          </div>
        </div>

        <div className="space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-xs font-bold rounded-full uppercase tracking-wider">{t('newArrival')}</span>
              <div className="flex items-center text-amber-500 text-sm font-medium">
                <Star size={14} fill="currentColor" className="mr-1" />
                {product.rating} ({product.reviewCount} reviews)
              </div>
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-zinc-900">{product.name}</h1>
            <p className="text-3xl font-bold text-emerald-600">${product.price.toLocaleString()}</p>
            <p className="text-zinc-600 leading-relaxed">{product.description}</p>
          </div>

          <div className="pt-8 border-t border-zinc-100 space-y-6">
            <div className="flex items-center gap-4">
              <div className="flex items-center border border-zinc-200 rounded-xl overflow-hidden">
                <button className="px-4 py-2 hover:bg-zinc-50 transition-colors">-</button>
                <span className="px-4 py-2 font-medium border-x border-zinc-200">1</span>
                <button className="px-4 py-2 hover:bg-zinc-50 transition-colors">+</button>
              </div>
              <p className="text-sm text-zinc-400">{product.stock} {t('itemsLeft')}</p>
            </div>
            
            <div className="flex gap-4">
              <Button className="flex-1 py-4 text-lg" onClick={() => {
                if (product) {
                  addToCart(product);
                  alert(t('addedToCart'));
                }
              }}>{t('addToCart')}</Button>
              <Button variant="outline" className="p-4">
                <Star size={20} />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-8 border-t border-zinc-100">
            <div className="flex items-center gap-3 text-sm text-zinc-600">
              <Truck size={20} className="text-emerald-600" />
              <span>{t('freeShipping')}</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-zinc-600">
              <ShieldCheck size={20} className="text-emerald-600" />
              <span>{t('securePayment')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const SellerDashboard = () => {
  const { profile } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: '', description: '', price: 0, stock: 0, categoryId: '' });
  const { t } = useTranslation();

  useEffect(() => {
    if (!profile) return;
    const q = query(collection(db, 'products'), where('sellerId', '==', profile.uid));
    return onSnapshot(q, (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
    });
  }, [profile]);

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    try {
      await addDoc(collection(db, 'products'), {
        ...newProduct,
        sellerId: profile.uid,
        images: ['https://picsum.photos/seed/' + Math.random() + '/400/400'],
        rating: 0,
        reviewCount: 0,
        createdAt: new Date().toISOString()
      });
      setIsAdding(false);
      setNewProduct({ name: '', description: '', price: 0, stock: 0, categoryId: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'products');
    }
  };

  if (profile?.role !== 'seller' && profile?.role !== 'admin') {
    return <div className="py-24 text-center">{t('mustBeSeller')}</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('sellerCenter')}</h1>
          <p className="text-zinc-500">{t('manageProducts')}</p>
        </div>
        <Button onClick={() => setIsAdding(true)} className="gap-2">
          <Plus size={18} /> {t('addProduct')}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 space-y-2">
          <p className="text-sm text-zinc-500 font-medium uppercase tracking-wider">{t('totalSales')}</p>
          <p className="text-3xl font-bold">$12,450</p>
          <div className="text-emerald-500 text-xs font-bold">+12% from last month</div>
        </Card>
        <Card className="p-6 space-y-2">
          <p className="text-sm text-zinc-500 font-medium uppercase tracking-wider">{t('activeOrders')}</p>
          <p className="text-3xl font-bold">24</p>
          <div className="text-emerald-500 text-xs font-bold">8 ready to ship</div>
        </Card>
        <Card className="p-6 space-y-2">
          <p className="text-sm text-zinc-500 font-medium uppercase tracking-wider">{t('inventory')}</p>
          <p className="text-3xl font-bold">{products.length}</p>
          <div className="text-amber-500 text-xs font-bold">2 items low stock</div>
        </Card>
      </div>

      <Card>
        <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
          <h2 className="font-bold">{t('myProducts')}</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
            <input 
              type="text" 
              placeholder={t('search') + "..."} 
              className="pl-10 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-zinc-50 text-zinc-500 text-xs uppercase tracking-wider font-bold">
              <tr>
                <th className="px-6 py-4">{t('user')}</th>
                <th className="px-6 py-4">Price</th>
                <th className="px-6 py-4">Stock</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-zinc-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-zinc-100 overflow-hidden">
                        <img src={product.images[0]} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                      <span className="font-medium text-zinc-900">{product.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-medium text-zinc-900">${product.price}</td>
                  <td className="px-6 py-4 text-zinc-600">{product.stock}</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-bold rounded-full uppercase">Active</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="ghost" className="p-2 h-auto"><ChevronRight size={16} /></Button>
                      <Button variant="ghost" className="p-2 h-auto text-red-500 hover:bg-red-50" onClick={() => deleteDoc(doc(db, 'products', product.id))}><Trash2 size={16} /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden"
            >
              <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                <h2 className="text-xl font-bold">{t('addProduct')}</h2>
                <button onClick={() => setIsAdding(false)} className="text-zinc-400 hover:text-zinc-900"><X size={24} /></button>
              </div>
              <form onSubmit={handleAddProduct} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-500 uppercase">{t('user')}</label>
                  <input 
                    required
                    type="text" 
                    value={newProduct.name}
                    onChange={e => setNewProduct({...newProduct, name: e.target.value})}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    placeholder="e.g. Minimalist Watch"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-500 uppercase">{t('heroDesc')}</label>
                  <textarea 
                    required
                    value={newProduct.description}
                    onChange={e => setNewProduct({...newProduct, description: e.target.value})}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 h-24"
                    placeholder={t('heroDesc')}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-500 uppercase">Price ($)</label>
                    <input 
                      required
                      type="number" 
                      value={newProduct.price}
                      onChange={e => setNewProduct({...newProduct, price: Number(e.target.value)})}
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-500 uppercase">Stock</label>
                    <input 
                      required
                      type="number" 
                      value={newProduct.stock}
                      onChange={e => setNewProduct({...newProduct, stock: Number(e.target.value)})}
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>
                <div className="pt-4">
                  <Button type="submit" className="w-full py-4">{t('addProduct')}</Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const BottomNav = () => {
  const { cart } = useCart();
  const { profile } = useAuth();
  const { t } = useTranslation();
  const location = window.location.pathname;

  const NavItem = ({ to, icon: Icon, label, badge }: { to: string; icon: any; label: string; badge?: number }) => {
    const isActive = location === to;
    return (
      <Link to={to} className={cn(
        "flex flex-col items-center justify-center gap-1 flex-1 transition-colors",
        isActive ? "text-emerald-600" : "text-zinc-400 hover:text-zinc-600"
      )}>
        <div className="relative">
          <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
          {badge ? (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
              {badge}
            </span>
          ) : null}
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
      </Link>
    );
  };

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 h-20 bg-white/80 backdrop-blur-lg border-t border-zinc-100 flex items-center justify-around px-2 z-50">
      <NavItem to="/" icon={Store} label={t('shop')} />
      <NavItem to="/search" icon={Search} label={t('search')} />
      <NavItem to="/cart" icon={ShoppingCart} label={t('cart')} badge={cart.length} />
      {profile?.role === 'seller' && <NavItem to="/seller" icon={LayoutDashboard} label={t('seller')} />}
      {profile?.role === 'admin' && <NavItem to="/admin" icon={ShieldCheck} label={t('admin')} />}
      <NavItem to="/profile" icon={UserIcon} label={t('profile')} />
    </div>
  );
};

const Navbar = () => {
  const { profile, login, logout } = useAuth();
  const { language, setLanguage, t } = useTranslation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-40 w-full bg-white/80 backdrop-blur-md border-b border-zinc-100">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link to="/" className="text-2xl font-black tracking-tighter text-emerald-600">REVEND</Link>
          <div className="hidden md:flex items-center gap-6">
            <Link to="/" className="text-sm font-medium text-zinc-600 hover:text-zinc-900">{t('shop')}</Link>
            <Link to="/search" className="text-sm font-medium text-zinc-600 hover:text-zinc-900">{t('discover')}</Link>
            {profile?.role === 'seller' && <Link to="/seller" className="text-sm font-medium text-emerald-600 hover:text-emerald-700">{t('seller')}</Link>}
            {profile?.role === 'admin' && <Link to="/admin" className="text-sm font-medium text-emerald-600 hover:text-emerald-700">{t('admin')}</Link>}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => setLanguage(language === 'en' ? 'vi' : 'en')}
            className="text-[10px] font-black px-2 py-1 bg-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors uppercase tracking-widest"
          >
            {language === 'en' ? 'VI' : 'EN'}
          </button>

          <div className="hidden md:flex items-center bg-zinc-100 rounded-full px-4 py-2 gap-2">
            <Search size={16} className="text-zinc-400" />
            <input type="text" placeholder={t('search') + "..."} className="bg-transparent border-none text-sm focus:outline-none w-40" />
          </div>

          <Link to="/cart" className="relative p-2 text-zinc-600 hover:text-zinc-900 transition-colors">
            <ShoppingCart size={22} />
            <span className="absolute top-0 right-0 w-4 h-4 bg-emerald-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">0</span>
          </Link>

          {profile ? (
            <div className="flex items-center gap-3">
              <Link to="/profile" className="w-8 h-8 rounded-full overflow-hidden border border-zinc-200">
                <img src={profile.photoURL || ''} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </Link>
              <div className="hidden lg:block text-right">
                <p className="text-xs font-bold text-zinc-900 leading-none">{profile.displayName}</p>
                <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">{profile.role}</p>
              </div>
              <Button variant="ghost" onClick={logout} className="p-2 h-auto"><LogOut size={18} /></Button>
            </div>
          ) : (
            <Button onClick={login} className="px-6">{t('login')}</Button>
          )}

          <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="md:hidden p-2 text-zinc-600">
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-zinc-100 bg-white px-4 py-6 space-y-4"
          >
            <Link to="/" className="block text-lg font-medium">{t('shop')}</Link>
            <Link to="/search" className="block text-lg font-medium">{t('discover')}</Link>
            <Link to="/cart" className="block text-lg font-medium">{t('cart')}</Link>
            {profile?.role === 'seller' && <Link to="/seller" className="block text-lg font-medium text-emerald-600">{t('seller')}</Link>}
            {profile?.role === 'admin' && <Link to="/admin" className="block text-lg font-medium text-emerald-600">{t('admin')}</Link>}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

const AdminDashboard = () => {
  const { profile } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    if (profile?.role !== 'admin') return;
    return onSnapshot(collection(db, 'users'), (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile)));
    });
  }, [profile]);

  const seedCategories = async () => {
    const cats = ['Electronics', 'Fashion', 'Home & Living', 'Beauty', 'Sports', 'Books'];
    for (const name of cats) {
      await addDoc(collection(db, 'categories'), { name, createdAt: new Date().toISOString() });
    }
    alert('Categories seeded!');
  };

  if (profile?.role !== 'admin') return <div className="py-24 text-center">{t('noResults')}</div>;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">{t('admin')}</h1>
        <Button onClick={seedCategories}>Seed Initial Categories</Button>
      </div>
      <Card>
        <div className="p-6 border-b border-zinc-100"><h2 className="font-bold">{t('user')}</h2></div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-zinc-50 text-zinc-500 text-xs uppercase font-bold">
              <tr><th className="px-6 py-4">{t('user')}</th><th className="px-6 py-4">Email</th><th className="px-6 py-4">Role</th></tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {users.map(u => (
                <tr key={u.uid} className="hover:bg-zinc-50">
                  <td className="px-6 py-4 font-medium">{u.displayName}</td>
                  <td className="px-6 py-4 text-zinc-500">{u.email}</td>
                  <td className="px-6 py-4">
                    <select 
                      value={u.role} 
                      onChange={async (e) => await updateDoc(doc(db, 'users', u.uid), { role: e.target.value })}
                      className="bg-zinc-50 border border-zinc-200 rounded-lg px-2 py-1 text-xs"
                    >
                      <option value="buyer">Buyer</option>
                      <option value="seller">Seller</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

const SearchPage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      const allProducts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      if (searchQuery) {
        setProducts(allProducts.filter(p => 
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
          p.description.toLowerCase().includes(searchQuery.toLowerCase())
        ));
      } else {
        setProducts(allProducts);
      }
    });
  }, [searchQuery]);

  return (
    <div className="space-y-6 pb-20">
      <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-md pt-2 pb-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
          <input 
            type="text" 
            placeholder={t('searchPlaceholder')} 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-4 bg-zinc-100 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500/20 text-lg"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {products.map(product => (
          <ProductCard key={product.id} product={product} />
        ))}
        {products.length === 0 && (
          <div className="col-span-full text-center py-20 text-zinc-400">
            <Search size={48} className="mx-auto mb-4 opacity-20" />
            <p>{t('noResults')} "{searchQuery}"</p>
          </div>
        )}
      </div>
    </div>
  );
};

const CartPage = () => {
  const { cart, removeFromCart, total } = useCart();
  const { t } = useTranslation();
  const navigate = useNavigate();

  if (cart.length === 0) {
    return (
      <div className="max-w-4xl mx-auto space-y-8 pb-20">
        <h1 className="text-3xl font-bold tracking-tight">{t('cart')}</h1>
        <Card className="p-12 text-center space-y-4">
          <ShoppingCart size={64} className="mx-auto text-zinc-200" />
          <p className="text-zinc-500">{t('cartEmpty')}</p>
          <Link to="/"><Button>{t('browseProducts')}</Button></Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-32">
      <h1 className="text-3xl font-bold tracking-tight">{t('cart')}</h1>
      <div className="space-y-4">
        {cart.map((item) => (
          <Card key={item.id} className="p-4 flex gap-4">
            <div className="w-24 h-24 rounded-xl overflow-hidden bg-zinc-100">
              <img src={item.images[0]} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
            <div className="flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-zinc-900">{item.name}</h3>
                <p className="text-sm text-zinc-500">{t('qty')}: {item.cartQuantity}</p>
              </div>
              <div className="flex items-center justify-between">
                <p className="font-bold text-emerald-600">${(item.price * item.cartQuantity).toLocaleString()}</p>
                <button onClick={() => removeFromCart(item.id)} className="text-red-500 p-2 hover:bg-red-50 rounded-lg transition-colors">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="fixed bottom-20 left-0 right-0 p-4 bg-white border-t border-zinc-100 shadow-lg z-40 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <span className="text-zinc-500 font-medium">{t('totalAmount')}</span>
          <span className="text-2xl font-black text-zinc-900">${total.toLocaleString()}</span>
        </div>
        <Button className="w-full py-4 text-lg" onClick={() => alert('Checkout feature coming soon!')}>
          {t('checkout')}
        </Button>
      </div>
    </div>
  );
};

const ProfilePage = () => {
  const { profile } = useAuth();
  const { t } = useTranslation();
  if (!profile) return <div className="py-24 text-center">{t('login')}...</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">{t('profile')}</h1>
      <Card className="p-8 space-y-6">
        <div className="flex items-center gap-6">
          <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-emerald-50">
            <img src={profile.photoURL || ''} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">{profile.displayName}</h2>
            <p className="text-zinc-500">{profile.email}</p>
            <span className="inline-block mt-2 px-3 py-1 bg-zinc-100 text-zinc-600 text-xs font-bold rounded-full uppercase">{profile.role}</span>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 pt-6 border-t border-zinc-100">
          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-500 uppercase">{t('phoneNumber')}</label>
            <input type="text" defaultValue={profile.phoneNumber} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-500 uppercase">{t('address')}</label>
            <textarea defaultValue={profile.address} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl h-24" />
          </div>
          <Button className="w-full">{t('saveChanges')}</Button>
        </div>
      </Card>
    </div>
  );
};
const Footer = () => {
  const { t } = useTranslation();
  return (
    <footer className="bg-white border-t border-zinc-100 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
        <div className="space-y-6">
          <Link to="/" className="text-2xl font-black tracking-tighter text-emerald-600">REVEND</Link>
          <p className="text-zinc-500 text-sm leading-relaxed">
            {t('heroDesc')}
          </p>
        </div>
        <div>
          <h4 className="font-bold mb-6">{t('shop')}</h4>
          <ul className="space-y-4 text-sm text-zinc-500">
            <li><Link to="/" className="hover:text-zinc-900">{t('featuredProducts')}</Link></li>
            <li><Link to="/" className="hover:text-zinc-900">{t('newArrival')}</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-bold mb-6">Support</h4>
          <ul className="space-y-4 text-sm text-zinc-500">
            <li><Link to="/" className="hover:text-zinc-900">Help Center</Link></li>
            <li><Link to="/" className="hover:text-zinc-900">{t('freeShipping')}</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-bold mb-6">Join the Community</h4>
          <div className="flex gap-2">
            <input type="email" placeholder="Email address" className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2 text-sm flex-1 focus:outline-none" />
            <Button>Join</Button>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 pt-8 border-t border-zinc-100 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-zinc-400 font-medium uppercase tracking-widest">
        <p>© 2026 REVEND PLATFORM. ALL RIGHTS RESERVED.</p>
        <div className="flex gap-8">
          <Link to="/" className="hover:text-zinc-900">Privacy Policy</Link>
          <Link to="/" className="hover:text-zinc-900">Terms of Service</Link>
        </div>
      </div>
    </footer>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <div className="min-h-screen bg-white text-zinc-900 font-sans selection:bg-emerald-100 selection:text-emerald-900">
            <Navbar />
            <main className="max-w-7xl mx-auto px-4 py-4 md:py-8">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/product/:id" element={<ProductDetail />} />
                <Route path="/seller" element={<SellerDashboard />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/admin" element={<AdminDashboard />} />
              </Routes>
            </main>
            <BottomNav />
            <Footer />
          </div>
        </Router>
      </CartProvider>
    </AuthProvider>
  );
}
