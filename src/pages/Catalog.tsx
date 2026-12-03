import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../config/supabase';
import type { Product } from '../models/product.model';
import { productService } from '../services/product.service';
import { ProductCard } from '../components/products/ProductCard';
import { CartSidebar } from '../components/cart/CartSidebar';

interface Category {
  id: string;
  name: string;
}

export const Catalog = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('TODOS');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Multiplicador general para estimar precio de reventa / posible venta
  const [globalMultiplier, setGlobalMultiplier] = useState<number | null>(1.5);
  const [globalMultiplierText, setGlobalMultiplierText] = useState<string>('1.5');

  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showProfile, setShowProfile] = useState(false);
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;
  
  const navigate = useNavigate();

  const userProfileString = localStorage.getItem('user_profile');
  const userProfile = userProfileString ? JSON.parse(userProfileString) : null;

  useEffect(() => {
    const checkSecurity = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/login');
      }
    };
    checkSecurity();
  }, [navigate]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await productService.fetchProducts();
        setProducts(data);

        const { data: catData } = await supabase
          .from('categories')
          .select('*')
          .order('name', { ascending: true });
        if (catData) setCategories(catData);

      } catch (error) {
        console.error("No se pudieron cargar los datos");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory]);

  const filteredProducts = products.filter(product => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch =
      product.name.toLowerCase().includes(searchLower) ||
      (product.description && product.description.toLowerCase().includes(searchLower)) ||
      product.category.toLowerCase().includes(searchLower);

    const matchesCategory =
      selectedCategory === 'TODOS' || product.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentProducts = filteredProducts.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);

  return (
    <div className="h-screen flex flex-col bg-gray-100 font-sans overflow-hidden">
      
      {/* HEADER */}
      <header className="bg-black text-white p-3 md:p-4 shadow-md z-[60] flex items-center justify-between border-b border-yellow-600">
        <div className="w-1/4 md:w-1/3 flex items-center">
          <img src="/logo.png" alt="SA Scotto" className="h-8 md:h-12 w-auto object-contain" />
        </div>

        <div className="w-1/2 md:w-1/3 flex justify-center px-2">
          <input
            type="text"
            placeholder="Buscar..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full max-w-md px-3 py-1.5 md:py-2 rounded-full bg-gray-800 text-white placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
          />
        </div>

        <div className="w-1/4 md:w-1/3 flex justify-end relative">
          <button onClick={() => setShowProfile(!showProfile)} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <span className="hidden sm:block font-semibold text-gray-300 text-sm">Mi Cuenta</span>
            <img src="/user-icon.png" alt="Perfil" className="w-8 h-8 md:w-10 md:h-10 rounded-full shadow-md object-cover bg-white" />
          </button>

          {showProfile && (
            <div className="absolute top-12 right-0 bg-gray-900 border border-gray-700 rounded-lg shadow-2xl p-4 w-64 md:w-72 z-50">
              <h3 className="text-yellow-500 font-bold mb-3 border-b border-gray-700 pb-2">Perfil del Cliente</h3>
              <div className="text-sm text-gray-400 space-y-2 mb-4">
                {userProfile ? (
                  <>
                    <p><strong className="text-white">Nombre:</strong> {userProfile.name}</p>
                    <p><strong className="text-white">DNI:</strong> {userProfile.dni}</p>
                    <p><strong className="text-white">Email:</strong> {userProfile.email}</p>
                    <p><strong className="text-white">Tel:</strong> {userProfile.phone}</p>
                  </>
                ) : (
                  <p>Datos no disponibles.</p>
                )}
              </div>
              <button
                onClick={async () => {
                  await supabase.auth.signOut();
                  localStorage.removeItem('user_profile');
                  navigate('/login');
                }}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded transition-colors text-sm"
              >
                Cerrar Sesión
              </button>
            </div>
          )}
        </div>
      </header>

      {/* CUERPO PRINCIPAL */}
      <div className="flex flex-1 overflow-hidden relative">
        
        {/* SIDEBAR IZQUIERDO DE RUBROS (Escritorio) */}
        <aside className="hidden md:flex md:w-64 bg-[#0F172A] text-white flex-col border-r border-gray-800 shadow-lg z-20">
          <div className="p-4 border-b border-gray-800 bg-[#1E293B]">
            <h2 className="text-xs font-bold uppercase tracking-wider text-yellow-500">
              Seleccione un rubro
            </h2>
          </div>

          <nav className="flex-1 overflow-y-auto py-2">
            <button
              onClick={() => setSelectedCategory('TODOS')}
              className={`w-full text-left px-4 py-2.5 text-sm font-semibold transition-colors flex justify-between items-center ${
                selectedCategory === 'TODOS'
                  ? 'bg-yellow-600 text-black font-bold'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <span>Todos los artículos</span>
              <span className={`text-xs px-2 py-0.5 rounded-full ${selectedCategory === 'TODOS' ? 'bg-black text-white' : 'bg-gray-800 text-gray-400'}`}>
                {products.length}
              </span>
            </button>

            <div className="border-t border-gray-800 my-1"></div>

            {categories.map(cat => {
              const count = products.filter(p => p.category === cat.name).length;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors flex justify-between items-center ${
                    selectedCategory === cat.name
                      ? 'bg-yellow-600 text-black font-bold'
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }`}
                >
                  <span className="truncate pr-2">{cat.name}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${selectedCategory === cat.name ? 'bg-black text-white' : 'bg-gray-800 text-gray-400'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* CONTENEDOR CENTRAL: Selector Móvil + Catálogo + Paginación */}
        <div className="flex-1 flex flex-col overflow-hidden bg-gray-100">
          
          {/* SELECTOR DESPLEGABLE DE RUBROS (Solo Celular) */}
          <div className="md:hidden bg-[#0F172A] text-white p-2.5 border-b border-gray-800 z-20">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="w-full flex justify-between items-center bg-[#1E293B] px-3 py-2 rounded border border-gray-700 text-sm font-bold"
            >
              <span className="text-yellow-500">
                📂 Rubro: <span className="text-white">{selectedCategory === 'TODOS' ? 'Todos los artículos' : selectedCategory}</span>
              </span>
              <span className="text-gray-400">{mobileMenuOpen ? '▲' : '▼'}</span>
            </button>

            {mobileMenuOpen && (
              <div className="mt-2 max-h-60 overflow-y-auto bg-[#1E293B] rounded border border-gray-700 divide-y divide-gray-800">
                <button
                  onClick={() => { setSelectedCategory('TODOS'); setMobileMenuOpen(false); }}
                  className={`w-full text-left px-4 py-2.5 text-sm font-semibold flex justify-between ${
                    selectedCategory === 'TODOS' ? 'bg-yellow-600 text-black font-bold' : 'text-gray-200'
                  }`}
                >
                  <span>Todos los artículos</span>
                  <span>({products.length})</span>
                </button>
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => { setSelectedCategory(cat.name); setMobileMenuOpen(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm flex justify-between ${
                      selectedCategory === cat.name ? 'bg-yellow-600 text-black font-bold' : 'text-gray-200'
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span>({products.filter(p => p.category === cat.name).length})</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Zona Scrolleable de Productos */}
          <main className="flex-1 overflow-y-auto p-4 md:p-6">
            <div className="max-w-4xl mx-auto">
              
              {/* Encabezado indicador de rubro activo */}
              {selectedCategory !== 'TODOS' && (
                <div className="mb-4 flex items-center justify-between bg-white p-3 rounded-lg border border-gray-200 shadow-sm">
                  <span className="text-sm font-bold text-gray-800">
                    Mostrando rubro: <span className="text-yellow-700 uppercase">{selectedCategory}</span> ({filteredProducts.length})
                  </span>
                  <button
                    onClick={() => setSelectedCategory('TODOS')}
                    className="text-xs bg-gray-800 hover:bg-black text-white px-3 py-1.5 rounded font-bold transition-colors"
                  >
                    ← Ver todos
                  </button>
                </div>
              )}

              {/* Barra de Multiplicador General para reventa */}
              <div className="mb-4 bg-white p-3 rounded-lg border border-gray-200 shadow-sm flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-gray-600">
                  <span className="font-bold text-gray-800">Calculadora de reventa:</span> ingresá un multiplicador general para estimar el precio de <span className="font-bold text-blue-800">Posible venta</span>.
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-gray-500">Mult. general:</span>
                  <div className="inline-flex items-center bg-gray-50 border border-gray-300 rounded px-2 py-1">
                    <span className="text-xs font-bold text-gray-500 mr-1">x</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={globalMultiplierText}
                      onChange={(e) => {
                        const val = e.target.value;
                        setGlobalMultiplierText(val);
                        const num = parseFloat(val.replace(',', '.'));
                        if (!Number.isNaN(num) && num > 0) {
                          setGlobalMultiplier(num);
                        }
                      }}
                      className="w-14 bg-transparent text-sm font-bold text-gray-800 focus:outline-none text-center"
                    />
                  </div>
                </div>
              </div>

              {loading ? (
                <p className="text-center text-gray-500 mt-10 font-medium">Cargando catálogo...</p>
              ) : filteredProducts.length === 0 ? (
                <div className="text-center mt-10">
                  <p className="text-gray-500 text-lg">No se encontraron productos en este rubro.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {currentProducts.map(product => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      globalMultiplier={globalMultiplier}
                    />
                  ))}
                </div>
              )}
            </div>
          </main>

          {/* BARRA DE PAGINACIÓN FIJA ABAJO */}
          {!loading && totalPages > 1 && (
            <div className="bg-white border-t border-gray-200 p-3 flex justify-center items-center gap-4 shadow-md z-10">
              <span className="text-xs md:text-sm text-gray-600 font-semibold hidden sm:block">
                Mostrando {indexOfFirstItem + 1} a {Math.min(indexOfLastItem, filteredProducts.length)} de {filteredProducts.length}
              </span>
              <div className="flex gap-1 bg-gray-900 rounded p-1">
                <button 
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 bg-gray-800 text-white rounded hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  ◀
                </button>
                <span className="px-4 py-1 text-white font-bold bg-gray-700 rounded text-sm md:text-base">
                  {currentPage} de {totalPages}
                </span>
                <button 
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 bg-gray-800 text-white rounded hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  ▶
                </button>
              </div>
            </div>
          )}
        </div>
        
        {/* CARRITO LATERAL */}
        <CartSidebar />
      </div>
    </div>
  );
};