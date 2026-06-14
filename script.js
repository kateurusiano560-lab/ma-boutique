// Configuration Supabase
// Allez dans votre tableau de bord Supabase : Settings > API
// Copiez l'URL et la clé 'anon' public ci-dessous :
const SUPABASE_URL = "";
const SUPABASE_ANON_KEY = "";

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn("Attention : SUPABASE_URL et SUPABASE_ANON_KEY ne sont pas encore configurées.");
}

// Produits de test pour le rendu (s'affiche si Supabase n'est pas connecté)
const TEST_PRODUCTS = [
    {
        id: 'test-1',
        name: 'Powerbank 20000mAh',
        quantity: 12,
        purchase_price: 15.50,
        resale_price: 29.99,
        image_url: 'https://images.unsplash.com/photo-1609091839311-d536819bc248?w=500'
    },
    {
        id: 'test-2',
        name: 'Écouteurs Sans Fil Pro',
        quantity: 8,
        purchase_price: 25.00,
        resale_price: 59.00,
        image_url: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=500'
    },
    {
        id: 'test-3',
        name: 'Chargeur Rapide 65W',
        quantity: 25,
        purchase_price: 7.20,
        resale_price: 19.90,
        image_url: 'https://images.unsplash.com/photo-1629131726692-1accd0c53ce0?w=500'
    }
];

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Détection du mode Admin via l'URL (?admin=1)
const urlParams = new URLSearchParams(window.location.search);
const isAdmin = urlParams.get('admin') === '1';
let editingId = null;

// Éléments DOM
const adminSection = document.getElementById('admin-section');
const adminIndicator = document.getElementById('admin-indicator');
const productGrid = document.getElementById('product-grid');
const productForm = document.getElementById('product-form');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-edit');
const loader = document.getElementById('loader');

document.addEventListener('DOMContentLoaded', () => {
    if (isAdmin) {
        adminSection.classList.remove('hidden');
        adminIndicator.classList.remove('hidden');
    }
    fetchProducts();
});

// Récupération des données
async function fetchProducts() {
    // Si les clés ne sont pas renseignées, on affiche directement les produits de test
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        console.info("Mode démo : Affichage des produits de test.");
        renderProducts(TEST_PRODUCTS);
        loader.style.display = 'none';
        return;
    }

    try {
        let { data: products, error } = await supabaseClient
            .from('products')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        renderProducts(products);
    } catch (error) {
        console.error('Erreur lors du chargement:', error.message);
        renderProducts(TEST_PRODUCTS); // Fallback sur les tests en cas d'erreur
    } finally {
        loader.style.display = 'none';
    }
}

// Affichage des produits
function renderProducts(products) {
    productGrid.innerHTML = '';
    products.forEach(product => {
        const card = document.createElement('div');
        card.className = 'card';
        
        let imgHtml = '';
        if (product.image_url) {
            imgHtml = `<img src="${product.image_url}" alt="${product.name}" class="card-img" onerror="this.style.display='none'">`;
        }

        let lowStockBadge = '';
        if (product.quantity < 5) {
            lowStockBadge = `<span class="badge-low-stock">Stock faible</span>`;
        }

        let adminContent = '';
        if (isAdmin) {
            const profit = (product.resale_price - product.purchase_price).toFixed(2);
            adminContent = `
                <div class="admin-details">
                    <p>Achat : ${product.purchase_price}€</p>
                    <p>Bénéfice : <span style="color:var(--success)">+${profit}€</span></p>
                    <div class="admin-actions">
                        <button class="btn-edit" onclick="startEdit('${product.id}', '${product.name.replace(/'/g, "\\'")}', ${product.quantity}, ${product.purchase_price}, ${product.resale_price}, '${product.image_url || ''}')">Modifier</button>
                        <button class="btn-delete" onclick="deleteProduct('${product.id}')">Supprimer</button>
                    </div>
                </div>
            `;
        }

        card.innerHTML = `
            ${imgHtml}
            ${lowStockBadge}
            <h3>${product.name}</h3>
            <p>Quantité : <strong>${product.quantity}</strong></p>
            <div class="price-tag">${product.resale_price}€</div>
            ${adminContent}
        `;
        productGrid.appendChild(card);
    });
}

// Ajout d'un produit (Admin seulement)
// Fonctions Admin
window.deleteProduct = async (id) => {
    if (!confirm("Voulez-vous vraiment supprimer ce produit ?")) return;
    
    const { error } = await supabaseClient
        .from('products')
        .delete()
        .eq('id', id);

    if (error) alert("Erreur : " + error.message);
    else fetchProducts();
};

window.startEdit = (id, name, quantity, purchase, resale, imageUrl) => {
    editingId = id;
    document.getElementById('name').value = name;
    document.getElementById('quantity').value = quantity;
    document.getElementById('purchase_price').value = purchase;
    document.getElementById('resale_price').value = resale;
    document.getElementById('image_url').value = imageUrl;
    
    submitBtn.textContent = "Enregistrer les modifications";
    cancelBtn.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

cancelBtn.addEventListener('click', () => {
    editingId = null;
    productForm.reset();
    submitBtn.textContent = "Ajouter au stock";
    cancelBtn.classList.add('hidden');
});

// Gestion de la soumission (Ajout ou Modification)
productForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const newProduct = {
        name: document.getElementById('name').value,
        quantity: parseInt(document.getElementById('quantity').value),
        image_url: document.getElementById('image_url').value,
        purchase_price: parseFloat(document.getElementById('purchase_price').value),
        resale_price: parseFloat(document.getElementById('resale_price').value)
    };

    let error;
    if (editingId) {
        // Mode Modification
        const result = await supabaseClient
            .from('products')
            .update(newProduct)
            .eq('id', editingId);
        error = result.error;
    } else {
        // Mode Ajout
        const result = await supabaseClient
            .from('products')
            .insert([newProduct]);
        error = result.error;
    }

    if (error) {
        alert("Erreur : " + error.message);
    } else {
        cancelBtn.click(); // Réinitialise le formulaire et l'état
        fetchProducts();
    }
});