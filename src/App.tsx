import { useEffect, useMemo, useRef, useState } from 'react'
import type { Dispatch, FormEvent, SetStateAction } from 'react'
import { supabase } from './lib/supabase'
import './App.css'

type MenuItem = {
  id: number
  name: string
  description: string
  price: number
  category: string
  image_url: string
  badge: string
  available: boolean
  discount_percent?: number
}

type CartLine = {
  id: number
  name: string
  price: number
  image_url: string
  quantity: number
  notes: string
}

type Reward = {
  id: number
  name: string
  description: string
  image_url: string
  points_cost: number
  stock: number
  active: boolean
}

type StoreOrder = {
  id: string
  customer: string
  createdAt: string
  items: CartLine[]
  address: string
  payment: string
  status: 'Pago' | 'Pendente'
  total: number
  needsChange?: string
  changeFor?: string
}

const fallbackItems: MenuItem[] = [
  { id: 1, name: 'Monster Double', category: 'Hambúrgueres', description: 'Dois blends 180g, queijo cheddar duplo, bacon crocante e molho secreto.', price: 48.9, badge: 'Bestseller', image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=85', available: true, discount_percent: 15 },
  { id: 2, name: 'Classic Cia', category: 'Hambúrgueres', description: 'Blend 180g, queijo prato, cebola crispy e molho da casa.', price: 38.9, badge: 'Clássico', image_url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=700&q=85', available: true, discount_percent: 15 },
  { id: 3, name: 'Cia Chicken', category: 'Hambúrgueres', description: 'Frango crocante, queijo, alface, tomate e maionese defumada.', price: 36.9, badge: 'Novo', image_url: 'https://images.unsplash.com/photo-1615297928064-24977384d0da?auto=format&fit=crop&w=700&q=85', available: true, discount_percent: 10 },
  { id: 4, name: 'Porção Especial', category: 'Porções', description: 'Batatas rústicas, queijo, bacon crocante e ervas frescas.', price: 32.9, badge: 'Para compartilhar', image_url: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=700&q=85', available: true, discount_percent: 10 },
]

const categories = ['🔥 Promoções da Semana', 'Hambúrgueres', 'Cachorros-quentes', 'Porções', 'Meias Porções', 'Sucos', 'Refrigerantes', 'Cervejas', 'Sobremesas']

const exampleDiscounts: Record<string, number> = {
  'Monster Double': 15,
  'Classic Cia': 15,
  'Cia Chicken': 10,
  'Porção Especial': 10,
  'Porção Gourmet': 10,
}

const getDiscount = (product: MenuItem) => product.discount_percent ?? exampleDiscounts[product.name] ?? 0

function SearchIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
}

function BagIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>
}

const emptyItem = {
  name: '',
  description: '',
  price: '',
  category: 'Hambúrgueres',
  image_url: '',
  badge: '',
  available: true,
}

function App() {
  const [items, setItems] = useState<MenuItem[]>(fallbackItems)
  const [activeCategory, setActiveCategory] = useState(categories[0])
  const [search, setSearch] = useState('')
  const [favorites, setFavorites] = useState<number[]>([])
  const [userEmail, setUserEmail] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  const [authMessage, setAuthMessage] = useState('')
  const [adminRoute, setAdminRoute] = useState(window.location.hash === '#admin')
  const [cartRoute, setCartRoute] = useState(window.location.hash === '#cart')
  const [rewardsRoute, setRewardsRoute] = useState(window.location.hash === '#rewards')
  const [ordersRoute, setOrdersRoute] = useState(window.location.hash === '#orders')
  const [profileRoute, setProfileRoute] = useState(window.location.hash === '#profile')
  const [authLoading, setAuthLoading] = useState(true)
  const loggingOutRef = useRef(false)
  const [points, setPoints] = useState(0)
  const [profileName, setProfileName] = useState('')
  const [rewards, setRewards] = useState<Reward[]>([])
  const [cart, setCart] = useState<CartLine[]>(() => {
    try {
      const stored = localStorage.getItem('burguer-cia-cart')
      return stored ? JSON.parse(stored) as CartLine[] : []
    } catch {
      return []
    }
  })
  const [orders, setOrders] = useState<StoreOrder[]>(() => {
    try {
      const stored = localStorage.getItem('burguer-cia-orders')
      return stored ? JSON.parse(stored) as StoreOrder[] : []
    } catch {
      return []
    }
  })
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0)

  useEffect(() => {
    localStorage.setItem('burguer-cia-cart', JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    localStorage.setItem('burguer-cia-orders', JSON.stringify(orders))
  }, [orders])

  const refreshItems = async () => {
    const { data, error } = await supabase.from('menu_items').select('*').order('id')
    if (!error && data) setItems(data as MenuItem[])
  }

  const refreshRewards = async () => {
    const { data, error } = await supabase.from('rewards').select('*').eq('active', true).order('points_cost')
    if (!error && data) setRewards(data as Reward[])
  }

  const refreshProfile = async () => {
    if (loggingOutRef.current) return
    const { data: { user }, error: sessionError } = await supabase.auth.getUser()
    if (loggingOutRef.current) return
    setUserEmail(user?.email ?? '')
    if (sessionError || !user) {
      setIsAdmin(false)
      setAuthLoading(false)
      return
    }
    const { data: profile } = await supabase.from('profiles').select('name, role, points').eq('id', user.id).maybeSingle()
    setProfileName(profile?.name || '')
    setPoints(Number(profile?.points ?? 0))
    const { data: adminResult, error: adminError } = await supabase.rpc('is_admin')
    setIsAdmin(!adminError && adminResult === true)
    setAuthLoading(false)
  }

  useEffect(() => {
    void refreshItems()
    void refreshRewards()
    void refreshProfile()
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (loggingOutRef.current) return
      if (event === 'SIGNED_OUT' || !session) {
        setUserEmail('')
        setIsAdmin(false)
        setPoints(0)
        setAuthLoading(false)
        return
      }
      setUserEmail(session.user.email ?? '')
      void refreshProfile()
    })
    const handleHashChange = () => {
      setAdminRoute(window.location.hash === '#admin')
      setCartRoute(window.location.hash === '#cart')
      setRewardsRoute(window.location.hash === '#rewards')
      setOrdersRoute(window.location.hash === '#orders')
      setProfileRoute(window.location.hash === '#profile')
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => {
      data.subscription.unsubscribe()
      window.removeEventListener('hashchange', handleHashChange)
    }
  }, [])

  const openAdmin = () => {
    window.location.hash = 'admin'
  }

  const addToCart = (product: MenuItem, promotionalPrice: number) => {
    setCart((current) => {
      const existing = current.find((line) => line.id === product.id)
      if (existing) {
        return current.map((line) => line.id === product.id ? { ...line, quantity: line.quantity + 1 } : line)
      }
      return [...current, {
        id: product.id,
        name: product.name,
        price: promotionalPrice,
        image_url: product.image_url,
        quantity: 1,
        notes: '',
      }]
    })
  }

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase()
    return items.filter((product) => {
      const matchesCategory = activeCategory === categories[0] || product.category === activeCategory
      const matchesSearch = !term || `${product.name} ${product.description}`.toLowerCase().includes(term)
      return product.available && matchesCategory && matchesSearch
    })
  }, [activeCategory, items, search])

  const toggleFavorite = (id: number) => {
    setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAuthMessage('')
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email'))
    const password = String(form.get('password'))
    const name = String(form.get('name') ?? '')
    if (authMode === 'signup') {
      const { error } = await supabase.auth.signUp({ email, password, options: { data: { name } } })
      setAuthMessage(error ? error.message : 'Conta criada. Confirme o e-mail se solicitado e faça login.')
      if (!error) setAuthMode('login')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setAuthMessage(error.message)
      else {
        setAuthOpen(false)
        await refreshProfile()
      }
    }
  }

  const logout = async () => {
    const protectedRoutes = ['#admin', '#orders', '#rewards', '#cart']
    loggingOutRef.current = true
    setAuthOpen(false)
    setAuthMessage('')
    setAuthLoading(false)
    setIsAdmin(false)
    setUserEmail('')
    setPoints(0)
    try {
      await supabase.auth.signOut()
    } catch {
      // Clear the local view even if Supabase cannot reach the network.
    }
    setIsAdmin(false)
    setUserEmail('')
    setPoints(0)
    if (protectedRoutes.includes(window.location.hash)) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
      setAdminRoute(false)
      setOrdersRoute(false)
      setRewardsRoute(false)
      setCartRoute(false)
      setProfileRoute(false)
    }
    window.setTimeout(() => {
      loggingOutRef.current = false
    }, 300)
  }

  const claimInitialAdmin = async () => {
    const { error } = await supabase.rpc('claim_initial_admin')
    if (error) setAuthMessage(error.message)
    else {
      await refreshProfile()
      setAuthMessage('Conta configurada como administrador inicial.')
      window.location.hash = 'admin'
    }
  }

  if (authLoading) {
    return <main className="admin-access-page"><p>Carregando conta...</p></main>
  }

  if (adminRoute) {
    if (isAdmin) {
      return <AdminPanel items={items} onClose={() => { window.location.hash = '' }} onChange={refreshItems} />
    }
    return (
      <main className="admin-access-page">
        <h1>Acesso administrativo</h1>
        <p>{userEmail ? 'Esta conta não possui acesso de administrador.' : 'Entre com uma conta administrativa.'}</p>
        <a href="#">Voltar ao site</a>
      </main>
    )
  }

  if (ordersRoute) {
    if (!isAdmin) {
      return (
        <main className="admin-access-page">
          <h1>Acesso administrativo</h1>
          <p>Somente administradores podem organizar pedidos.</p>
          <a href="#">Voltar ao site</a>
        </main>
      )
    }
    return <OrdersPage orders={orders} setOrders={setOrders} onClose={() => { window.location.hash = '' }} />
  }

  if (cartRoute) {
    if (!userEmail) {
      return (
        <main className="admin-access-page">
          <h1>Meu carrinho</h1>
          <p>Entre ou cadastre-se para visualizar e montar seu pedido.</p>
          <a href="#">Voltar ao site</a>
        </main>
      )
    }
    const awardPurchase = async (amount: number) => {
      await supabase.rpc('award_purchase', { purchase_amount: amount })
      await refreshProfile()
    }
    return <CartPage
      cart={cart}
      setCart={setCart}
      customerEmail={userEmail}
      onPlaceOrder={(order) => setOrders((current) => [order, ...current])}
      onClose={() => { window.location.hash = '' }}
      onPurchase={awardPurchase}
    />
  }

  if (rewardsRoute) {
    if (!userEmail) {
      return <main className="admin-access-page"><h1>Pontos e recompensas</h1><p>Entre na conta para consultar seus pontos e resgatar recompensas.</p><a href="#">Voltar ao site</a></main>
    }
    return <RewardsPage points={points} rewards={rewards} onClose={() => { window.location.hash = '' }} onRedeemed={async () => { await refreshProfile(); await refreshRewards() }} />
  }

  if (profileRoute) {
    return (
      <ProfilePage
        name={profileName}
        email={userEmail}
        points={points}
        isAdmin={isAdmin}
        onLogin={() => { window.location.hash = ''; setAuthOpen(true); setAuthMode('login') }}
        onSignup={() => { window.location.hash = ''; setAuthOpen(true); setAuthMode('signup') }}
        onLogout={logout}
        onClose={() => { window.location.hash = '' }}
      />
    )
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href="#" aria-label="Burguer e Cia home">
            <img className="brand-mark" src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=160&q=85" alt="Lanche" />
            <span>Burguer <b>e Cia</b></span>
          </a>
          <nav className="desktop-nav" aria-label="Principal">
            <a className="active" href="#">Home</a>
            <a href="#menu">Cardápio</a>
            {isAdmin && <a href="#orders">Pedidos</a>}
            <a href="#profile">Perfil</a>
          </nav>
          <div className="header-actions">
            <label className="search"><SearchIcon /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar no cardápio..." aria-label="Buscar no cardápio" /></label>
            {userEmail ? (
              <div className="account-actions">
                <button className="points-button" onClick={() => { window.location.hash = 'rewards' }}>{points} pts</button>
                {isAdmin && <button className="admin-button" onClick={openAdmin}>Painel administrativo</button>}
                {!isAdmin && <button className="admin-button" onClick={claimInitialAdmin}>Inicial do administrador</button>}
                <button className="auth-button" onClick={logout}>Sair</button>
              </div>
            ) : (
              <div className="guest-auth-actions">
                <button className="login-button" onClick={() => { setAuthOpen(true); setAuthMode('login'); setAuthMessage('') }}>Entrar</button>
                <button className="signup-button" onClick={() => { setAuthOpen(true); setAuthMode('signup'); setAuthMessage('') }}>Cadastrar</button>
              </div>
            )}
            {userEmail && <a id="cart" className="cart-button" href="#cart" aria-label={`Carrinho com ${cartCount} itens`}><BagIcon /><span>{cartCount}</span></a>}
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div><h1>Lanches saborosos<br/><em>e porções especiais.</em></h1><p>Ingredientes selecionados e sabores preparados com cuidado para você aproveitar.</p></div>
        </section>

        <section className="category-section" aria-label="Categorias"><div className="category-rail">{categories.map((category) => <button key={category} className={activeCategory === category ? 'category active' : 'category'} onClick={() => setActiveCategory(category)}>{category}</button>)}</div></section>

        <section id="menu" className="menu-section">
          <div className="section-heading"><h2>{activeCategory === categories[0] ? 'Promoções da Semana' : activeCategory}</h2><button>Ver todos →</button></div>
          {filteredProducts.length ? <div className="product-grid">{filteredProducts.map((product) => {
            const discount = activeCategory === categories[0] ? getDiscount(product) : 0
            const promotionalPrice = discount ? Number(product.price) * (1 - discount / 100) : Number(product.price)
            return <article className="product-card" key={product.id}>
            <div className="product-image"><img src={product.image_url} alt={product.name} />{discount > 0 && <span className="discount-badge">-{discount}%</span>}<button className={favorites.includes(product.id) ? 'favorite selected' : 'favorite'} onClick={() => toggleFavorite(product.id)} aria-label={`${favorites.includes(product.id) ? 'Remover' : 'Adicionar'} ${product.name} dos favoritos`}>♥</button></div>
            <div className="product-content"><div className="product-title"><h3>{product.name}</h3>{product.badge && <span>{product.badge}</span>}</div><p>{product.description}</p><div className="product-footer"><div><small>{discount ? 'Preço promocional' : 'Preço'}</small>{discount > 0 && <s className="old-price">R$ {Number(product.price).toFixed(2).replace('.', ',')}</s>}<strong>R$ {promotionalPrice.toFixed(2).replace('.', ',')}</strong></div>{userEmail && <button onClick={() => addToCart(product, promotionalPrice)} aria-label={`Adicionar ${product.name} ao carrinho`}>+</button>}</div></div>
          </article>
          })}</div> : <div className="empty-state"><strong>Nenhum item encontrado</strong><p>Tente outro termo ou categoria.</p></div>}
        </section>

      </main>

      <footer><div className="footer-inner"><div><a className="brand" href="#"><img className="brand-mark" src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=160&q=85" alt="Lanche" /><span>Burguer <b>e Cia</b></span></a><p>Lanches saborosos e atendimento desde 2018.</p></div><div><strong>Contato</strong><a href="tel:+5543999724554">(43) 99972-4554</a><span>Rua Santa Catarina, 264</span></div></div></footer>
      <nav className="mobile-nav" aria-label="Navegação móvel">
        <a href="#">⌂<span>Início</span></a>
        <a href="#menu">≡<span>Cardápio</span></a>
        {isAdmin && <a href="#orders">▤<span>Pedidos</span></a>}
        {isAdmin ? <a href="#admin">⚙<span>Painel</span></a> : <a href="#profile">◉<span>Perfil</span></a>}
        {isAdmin && <a href="#profile">◉<span>Perfil</span></a>}
      </nav>

      {authOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setAuthOpen(false) }}><div className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="modal-close" onClick={() => setAuthOpen(false)} aria-label="Fechar">×</button>
        <h2 id="auth-title">{authMode === 'login' ? 'Entrar' : 'Criar conta'}</h2>
        <form onSubmit={handleAuth}>
          {authMode === 'signup' && <label>Nome<input name="name" required /></label>}
          <label>E-mail<input name="email" type="email" required /></label>
          <label>Senha<input name="password" type="password" minLength={6} required /></label>
          <button className="primary-button" type="submit">{authMode === 'login' ? 'Entrar' : 'Criar conta'}</button>
        </form>
        {authMessage && <p className="auth-message">{authMessage}</p>}
        {userEmail && !isAdmin && <button className="claim-button" onClick={claimInitialAdmin}>Tornar esta conta administrador inicial</button>}
        <button className="switch-auth" onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}>{authMode === 'login' ? 'Não tem conta? Cadastre-se' : 'Já tem conta? Entrar'}</button>
      </div></div>}

    </div>
  )
}

function OrdersPage({ orders, setOrders, onClose }: { orders: StoreOrder[]; setOrders: Dispatch<SetStateAction<StoreOrder[]>>; onClose: () => void }) {
  const [filter, setFilter] = useState<'Todos' | 'Pago' | 'Pendente'>('Todos')
  const visibleOrders = orders.filter((order) => filter === 'Todos' || order.status === filter)

  const updateStatus = (id: string, status: 'Pago' | 'Pendente') => {
    setOrders((current) => current.map((order) => order.id === id ? { ...order, status } : order))
  }

  return (
    <main className="orders-page">
      <div className="orders-header">
        <div><small>Painel administrativo</small><h1>Pedidos</h1></div>
        <button onClick={onClose}>Voltar ao site</button>
      </div>
      <div className="orders-summary">
        <div><span>Total</span><strong>{orders.length}</strong></div>
        <div><span>Pagos</span><strong>{orders.filter((order) => order.status === 'Pago').length}</strong></div>
        <div><span>Pendentes</span><strong>{orders.filter((order) => order.status === 'Pendente').length}</strong></div>
      </div>
      <div className="orders-filter" aria-label="Filtrar pedidos">
        {(['Todos', 'Pago', 'Pendente'] as const).map((option) => (
          <button className={filter === option ? 'active' : ''} key={option} onClick={() => setFilter(option)}>{option}</button>
        ))}
      </div>
      <section className="orders-list">
        {visibleOrders.map((order) => (
          <article className="order-admin-card" key={order.id}>
            <div className="order-admin-top">
              <div><small>{order.id}</small><h2>{order.customer || 'Cliente'}</h2></div>
              <span className={order.status === 'Pago' ? 'status-paid' : 'status-pending'}>{order.status}</span>
            </div>
            <p className="order-date">{new Date(order.createdAt).toLocaleString('pt-BR')}</p>
            <div className="order-admin-content">
              <div>
                <strong>Itens</strong>
                {order.items.map((item) => <p key={item.id}>{item.quantity}x {item.name}{item.notes ? ` — ${item.notes}` : ''}</p>)}
              </div>
              <div>
                <strong>Entrega</strong>
                <p>{order.address}</p>
              </div>
              <div>
                <strong>Pagamento</strong>
                <p>{order.payment}{order.payment === 'Dinheiro' && order.needsChange ? ` · Troco: ${order.needsChange}${order.needsChange === 'Sim' ? ` para R$ ${Number(order.changeFor).toFixed(2).replace('.', ',')}` : ''}` : ''}</p>
              </div>
            </div>
            <div className="order-admin-footer">
              <strong>Total: R$ {order.total.toFixed(2).replace('.', ',')}</strong>
              <div>
                <button className={order.status === 'Pendente' ? 'status-action active' : 'status-action'} onClick={() => updateStatus(order.id, 'Pendente')}>Pendente</button>
                <button className={order.status === 'Pago' ? 'status-action active paid' : 'status-action'} onClick={() => updateStatus(order.id, 'Pago')}>Pago</button>
              </div>
            </div>
          </article>
        ))}
        {visibleOrders.length === 0 && <p className="orders-empty">Nenhum pedido nesta situação.</p>}
      </section>
    </main>
  )
}

function ProfilePage({
  name,
  email,
  points,
  isAdmin,
  onLogin,
  onSignup,
  onLogout,
  onClose,
}: {
  name: string
  email: string
  points: number
  isAdmin: boolean
  onLogin: () => void
  onSignup: () => void
  onLogout: () => Promise<void>
  onClose: () => void
}) {
  const initials = name
    ? name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
    : email.slice(0, 2).toUpperCase()

  return (
    <main className="profile-page">
      <div className="profile-header">
        <button type="button" onClick={onClose}>← Voltar</button>
      </div>
      <section className="profile-card">
        {email ? (
          <>
            <div className="profile-avatar" aria-hidden="true">{initials || 'U'}</div>
            <h1>{name || 'Minha conta'}</h1>
            <p className="profile-email">{email}</p>
            <div className="profile-stats">
              <div><span>Saldo</span><strong>{points} pontos</strong></div>
              <div><span>Conta</span><strong>{isAdmin ? 'Administrador' : 'Cliente'}</strong></div>
            </div>
            <div className="profile-actions">
              <button type="button" onClick={() => { window.location.hash = 'rewards' }}>Ver recompensas</button>
              {isAdmin && <button type="button" onClick={() => { window.location.hash = 'admin' }}>Painel administrativo</button>}
              <button type="button" className="profile-logout" onClick={() => void onLogout()}>Sair da conta</button>
            </div>
          </>
        ) : (
          <>
            <div className="profile-avatar" aria-hidden="true">U</div>
            <h1>Meu perfil</h1>
            <p className="profile-email">Entre ou cadastre-se para ver seus dados e pontos.</p>
            <div className="profile-actions">
              <button type="button" onClick={onLogin}>Entrar</button>
              <button type="button" onClick={onSignup}>Cadastrar</button>
            </div>
          </>
        )}
      </section>
    </main>
  )
}

function CartPage({
  cart,
  setCart,
  customerEmail,
  onClose,
  onPurchase,
  onPlaceOrder,
}: {
  cart: CartLine[]
  setCart: Dispatch<SetStateAction<CartLine[]>>
  customerEmail: string
  onClose: () => void
  onPurchase: (amount: number) => Promise<void>
  onPlaceOrder: (order: StoreOrder) => void
}) {
  const [address, setAddress] = useState('')
  const [payment, setPayment] = useState('')
  const [needsChange, setNeedsChange] = useState('')
  const [changeFor, setChangeFor] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [pixScreen, setPixScreen] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')
  const subtotal = cart.reduce((sum, line) => sum + line.price * line.quantity, 0)
  const deliveryFee = cart.length ? 8.9 : 0
  const total = subtotal + deliveryFee

  const placeOrder = (status: 'Pago' | 'Pendente') => {
    onPlaceOrder({
      id: `PED-${Date.now().toString().slice(-8)}`,
      customer: customerEmail,
      createdAt: new Date().toISOString(),
      items: cart.map((line) => ({ ...line })),
      address,
      payment,
      status,
      total,
      needsChange: payment === 'Dinheiro' ? needsChange : undefined,
      changeFor: payment === 'Dinheiro' && needsChange === 'Sim' ? changeFor : undefined,
    })
  }

  const changeQuantity = (id: number, amount: number) => {
    setCart((current) => current
      .map((line) => line.id === id ? { ...line, quantity: line.quantity + amount } : line)
      .filter((line) => line.quantity > 0))
  }

  const updateNotes = (id: number, notes: string) => {
    setCart((current) => current.map((line) => line.id === id ? { ...line, notes } : line))
  }

  const removeLine = (id: number) => {
    setCart((current) => current.filter((line) => line.id !== id))
  }

  const finalizeOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!address.trim()) {
      setCheckoutError('Informe o endereço completo para confirmar o pedido.')
      return
    }
    setCheckoutError('')
    if (!payment) return
    if (payment === 'Dinheiro' && !needsChange) return
    if (payment === 'Dinheiro' && needsChange === 'Sim' && (!changeFor || Number(changeFor) < total)) return
    if (payment === 'Pix') {
      setPixScreen(true)
      return
    }
    await onPurchase(subtotal)
    placeOrder('Pendente')
    setCart([])
    setConfirmed(true)
  }

  if (pixScreen) {
    const fakePixCode = '00020126580014BR.GOV.BCB.PIX0136exemplo-burguer-cia-qr-falso5204000053039865406' + total.toFixed(2) + '5802BR5920BURGUER E CIA6009SAO PAULO62070503***6304ABCD'
    return (
      <main className="cart-page">
        <section className="pix-payment-page">
          <button className="pix-back" type="button" onClick={() => setPixScreen(false)}>← Voltar ao pedido</button>
          <div className="pix-payment-header">
            <span className="pix-badge">PIX</span>
            <h1>Pague com Pix</h1>
            <p>Escaneie o QR Code ou copie o código abaixo.</p>
          </div>
          <div className="fake-qr" role="img" aria-label="QR Code Pix de demonstração">
            <div className="fake-qr-inner">
              {[...Array(25)].map((_, index) => <i key={index} />)}
            </div>
          </div>
          <strong className="pix-total">R$ {total.toFixed(2).replace('.', ',')}</strong>
          <label className="pix-code-label">Código Pix
            <textarea readOnly value={fakePixCode} />
          </label>
          <button type="button" className="copy-pix" onClick={() => void navigator.clipboard?.writeText(fakePixCode)}>Copiar código Pix</button>
          <button type="button" className="copy-pix pix-confirm-demo" onClick={async () => { await onPurchase(subtotal); placeOrder('Pago'); setCart([]); setConfirmed(true); setPixScreen(false) }}>Confirmar pagamento (demonstração)</button>
          <p className="pix-demo-note">Ambiente de demonstração — este QR Code não realiza pagamentos reais.</p>
        </section>
      </main>
    )
  }

  if (confirmed) {
    return (
      <main className="cart-page">
        <section className="order-confirmation">
          <span>✓</span>
          <h1>Pedido confirmado</h1>
          <p>Seu pedido foi confirmado nesta demonstração. Nenhum pedido foi enviado para um sistema externo.</p>
          <button onClick={onClose}>Voltar ao cardápio</button>
        </section>
      </main>
    )
  }

  return (
    <main className="cart-page">
      <div className="cart-header">
        <div><small>Meu pedido</small><h1>Carrinho</h1></div>
        <button onClick={onClose}>Voltar ao cardápio</button>
      </div>

      {cart.length === 0 ? (
        <section className="cart-empty">
          <h2>Seu carrinho está vazio</h2>
          <p>Adicione itens do cardápio para continuar.</p>
          <button onClick={onClose}>Ver cardápio</button>
        </section>
      ) : (
        <div className="cart-layout">
          <section className="cart-items" aria-label="Itens do carrinho">
            {cart.map((line) => (
              <article className="cart-line" key={line.id}>
                <img src={line.image_url} alt={line.name} />
                <div className="cart-line-info">
                  <div className="cart-line-title"><h2>{line.name}</h2><strong>R$ {(line.price * line.quantity).toFixed(2).replace('.', ',')}</strong></div>
                  <small className="cart-unit-price">R$ {line.price.toFixed(2).replace('.', ',')} cada</small>
                  <div className="quantity-controls">
                    <button type="button" onClick={() => changeQuantity(line.id, -1)} aria-label={`Diminuir ${line.name}`}>−</button>
                    <span>{line.quantity}</span>
                    <button type="button" onClick={() => changeQuantity(line.id, 1)} aria-label={`Aumentar ${line.name}`}>+</button>
                  </div>
                  <label>Observações
                    <textarea value={line.notes} onChange={(event) => updateNotes(line.id, event.target.value)} placeholder="Ex.: sem cebola" />
                  </label>
                  <button className="remove-line" type="button" onClick={() => removeLine(line.id)}>Remover</button>
                </div>
              </article>
            ))}
          </section>

          <form className="checkout-card" onSubmit={finalizeOrder}>
            <h2>Entrega e pagamento</h2>
            <label>Endereço completo
              <textarea value={address} onChange={(event) => {
                setAddress(event.target.value)
                if (event.target.value.trim()) setCheckoutError('')
              }} placeholder="Rua, número, bairro e complemento" />
            </label>
            {checkoutError && <p className="checkout-error" role="alert">{checkoutError}</p>}
            <fieldset>
              <legend>Forma de pagamento</legend>
              {['Pix', 'Cartão', 'Dinheiro'].map((method) => (
                <label className="payment-option" key={method}>
                  <input type="radio" name="payment" value={method} checked={payment === method} onChange={() => {
                    setPayment(method)
                    if (method !== 'Dinheiro') {
                      setNeedsChange('')
                      setChangeFor('')
                    }
                  }} required />
                  {method}
                </label>
              ))}
            </fieldset>
            {payment === 'Dinheiro' && (
              <fieldset className="change-options">
                <legend>Precisa de troco?</legend>
                {['Não', 'Sim'].map((option) => (
                  <label className="payment-option" key={option}>
                    <input type="radio" name="needs-change" value={option} checked={needsChange === option} onChange={() => {
                      setNeedsChange(option)
                      if (option === 'Não') setChangeFor('')
                    }} required />
                    {option}
                  </label>
                ))}
                {needsChange === 'Sim' && (
                  <label>Troco para quanto?
                    <input type="number" min={total} step="0.01" value={changeFor} onChange={(event) => setChangeFor(event.target.value)} required placeholder={`R$ ${total.toFixed(2).replace('.', ',')}`} />
                  </label>
                )}
              </fieldset>
            )}
            <div className="cart-summary" aria-live="polite" aria-atomic="true">
              <div><span>Subtotal</span><strong>R$ {subtotal.toFixed(2).replace('.', ',')}</strong></div>
              <div><span>Taxa de entrega</span><strong>R$ {deliveryFee.toFixed(2).replace('.', ',')}</strong></div>
              <div className="cart-total"><span>Total</span><strong>R$ {total.toFixed(2).replace('.', ',')}</strong></div>
            </div>
            <button className="finalize-order" type="submit">Finalizar pedido</button>
          </form>
        </div>
      )}
    </main>
  )
}

function RewardsPage({ points, rewards, onClose, onRedeemed }: { points: number; rewards: Reward[]; onClose: () => void; onRedeemed: () => Promise<void> }) {
  const [message, setMessage] = useState('')

  const redeem = async (reward: Reward) => {
    setMessage('')
    const { data, error } = await supabase.rpc('redeem_reward', { p_reward_id: reward.id, p_quantity: 1 })
    if (error) {
      setMessage(error.message)
      return
    }
    setMessage(`Recompensa resgatada! Saldo restante: ${data} pontos.`)
    await onRedeemed()
  }

  return (
    <main className="rewards-page">
      <div className="rewards-header">
        <div><small>Programa de fidelidade</small><h1>Minhas recompensas</h1></div>
        <button onClick={onClose}>Voltar ao site</button>
      </div>
      <section className="points-summary"><span>Saldo disponível</span><strong>{points} pontos</strong><p>Ganhe 1 ponto a cada R$ 10 gastos.</p></section>
      {message && <p className="rewards-message" role="status">{message}</p>}
      <div className="rewards-grid">
        {rewards.map((reward) => (
          <article className="reward-card" key={reward.id}>
            {reward.image_url && <img src={reward.image_url} alt={reward.name} />}
            <h2>{reward.name}</h2>
            {reward.description && <p>{reward.description}</p>}
            <small>{reward.stock} disponível(is)</small>
            <strong>{reward.points_cost} pontos</strong>
            <button disabled={points < reward.points_cost || reward.stock < 1} onClick={() => void redeem(reward)}>
              {points < reward.points_cost ? 'Pontos insuficientes' : 'Resgatar'}
            </button>
          </article>
        ))}
        {rewards.length === 0 && <p className="rewards-empty">Nenhuma recompensa disponível no momento.</p>}
      </div>
    </main>
  )
}

function AdminPanel({ items, onClose, onChange }: { items: MenuItem[]; onClose: () => void; onChange: () => Promise<void> }) {
  const [form, setForm] = useState(emptyItem)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const [rewards, setRewards] = useState<Reward[]>([])
  const [rewardForm, setRewardForm] = useState({ name: '', description: '', image_url: '', points_cost: '', stock: '', active: true })

  useEffect(() => {
    void supabase.from('rewards').select('*').order('points_cost').then(({ data }) => {
      if (data) setRewards(data as Reward[])
    })
  }, [])

  const saveReward = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const payload = { ...rewardForm, points_cost: Number(rewardForm.points_cost), stock: Number(rewardForm.stock) }
    const { error } = await supabase.from('rewards').insert(payload)
    if (error) setMessage(error.message)
    else {
      setRewardForm({ name: '', description: '', image_url: '', points_cost: '', stock: '', active: true })
      const { data } = await supabase.from('rewards').select('*').order('points_cost')
      if (data) setRewards(data as Reward[])
      setMessage('Recompensa cadastrada.')
    }
  }

  const removeReward = async (id: number) => {
    const { error } = await supabase.from('rewards').delete().eq('id', id)
    if (error) setMessage(error.message)
    else {
      setRewards((current) => current.filter((reward) => reward.id !== id))
      setMessage('Recompensa removida.')
    }
  }

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const payload = { ...form, price: Number(form.price) }
    const result = editingId
      ? await supabase.from('menu_items').update(payload).eq('id', editingId)
      : await supabase.from('menu_items').insert(payload)
    setMessage(result.error?.message ?? (editingId ? 'Item atualizado.' : 'Item criado.'))
    if (!result.error) {
      setForm(emptyItem)
      setEditingId(null)
      await onChange()
    }
  }

  const edit = (item: MenuItem) => {
    setEditingId(item.id)
    setForm({ name: item.name, description: item.description, price: String(item.price), category: item.category, image_url: item.image_url, badge: item.badge, available: item.available })
  }

  const remove = async (id: number) => {
    const { error } = await supabase.from('menu_items').delete().eq('id', id)
    setMessage(error?.message ?? 'Item removido.')
    if (!error) await onChange()
  }

  return <main className="admin-page"><div className="admin-panel">
    <div className="admin-header"><div><small>Painel administrador</small><h2>Cardápio</h2></div><button onClick={onClose} aria-label="Voltar ao site">Voltar ao site</button></div>
    <form className="item-form" onSubmit={save}>
      <input required placeholder="Nome" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <input required placeholder="Descrição" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      <input required type="number" min="0" step="0.01" placeholder="Preço" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
      <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{categories.slice(1).map((category) => <option key={category}>{category}</option>)}</select>
      <input placeholder="URL da imagem" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
      <input placeholder="Selo (opcional)" value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} />
      <label className="available"><input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} /> Disponível</label>
      <button className="primary-button" type="submit">{editingId ? 'Salvar alterações' : 'Adicionar item'}</button>
      {editingId && <button type="button" onClick={() => { setEditingId(null); setForm(emptyItem) }}>Cancelar edição</button>}
    </form>
    {message && <p className="admin-message">{message}</p>}
    <div className="admin-items">{items.map((item) => <div className="admin-item" key={item.id}><img src={item.image_url} alt="" /><div><strong>{item.name}</strong><small>R$ {Number(item.price).toFixed(2).replace('.', ',')} · {item.category}</small></div><button onClick={() => edit(item)}>Editar</button><button className="danger" onClick={() => remove(item.id)}>Remover</button></div>)}</div>
    <section className="admin-rewards">
      <h2>Recompensas por pontos</h2>
      <form className="item-form" onSubmit={saveReward}>
        <input required placeholder="Nome da recompensa" value={rewardForm.name} onChange={(e) => setRewardForm({ ...rewardForm, name: e.target.value })} />
        <input placeholder="Descrição" value={rewardForm.description} onChange={(e) => setRewardForm({ ...rewardForm, description: e.target.value })} />
        <input placeholder="URL da imagem" value={rewardForm.image_url} onChange={(e) => setRewardForm({ ...rewardForm, image_url: e.target.value })} />
        <input required type="number" min="1" placeholder="Custo em pontos" value={rewardForm.points_cost} onChange={(e) => setRewardForm({ ...rewardForm, points_cost: e.target.value })} />
        <input required type="number" min="0" placeholder="Estoque" value={rewardForm.stock} onChange={(e) => setRewardForm({ ...rewardForm, stock: e.target.value })} />
        <label className="available"><input type="checkbox" checked={rewardForm.active} onChange={(e) => setRewardForm({ ...rewardForm, active: e.target.checked })} /> Ativa</label>
        <button className="primary-button" type="submit">Cadastrar recompensa</button>
      </form>
      <div className="admin-items">{rewards.map((reward) => <div className="admin-item" key={reward.id}><img src={reward.image_url} alt="" /><div><strong>{reward.name}</strong><small>{reward.points_cost} pontos · estoque {reward.stock} · {reward.active ? 'ativa' : 'inativa'}</small></div><button className="danger" onClick={() => removeReward(reward.id)}>Remover</button></div>)}</div>
    </section>
  </div></main>
}

export default App
