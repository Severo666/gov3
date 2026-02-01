const express = require('express');
const path = require('path');
const fs = require('fs');
const url = require('url');
const app = express();

// ============================================
// CONFIGURAÇÃO DO PAYSHARK GATEWAY
// ============================================
const PAYSHARK_CONFIG = {
  publicKey: 'pk_VsYoi1yYVJeGYDtaaWTNL30COWfSW9pxf_PdpCn1FBOW2DVf',
  secretKey: 'sk_C8kqJdA7Y37GW44Dpnoyeq-GpAxqoslteH4f8DJdEY6G4VSX',
  apiUrl: 'https://api.paysharkgateway.com.br/v1/transactions',
  productTitle: 'Dieta da banana'
};

// Função para criar autenticação Basic
function getAuthHeader() {
  const credentials = Buffer.from(`${PAYSHARK_CONFIG.publicKey}:${PAYSHARK_CONFIG.secretKey}`).toString('base64');
  return `Basic ${credentials}`;
}

// ============================================
// MIDDLEWARE
// ============================================
app.use(express.json());

// ============================================
// FUNÇÃO AUXILIAR PARA ENCONTRAR ARQUIVOS
// ============================================
function findFile(requestPath) {
  const possiblePaths = [
    path.join(__dirname, requestPath),
    path.join(__dirname, requestPath.replace(/^\//, '')),
    path.join(__dirname, '_next', requestPath.replace(/^\/_next\//, '')),
    path.join(__dirname, '_next', requestPath.replace(/^\//, '')),
  ];

  for (const filePath of possiblePaths) {
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      return filePath;
    }
  }
  return null;
}

// ============================================
// ROTA PARA OTIMIZADOR DE IMAGENS
// ============================================
app.get('/_next/image', (req, res) => {
  try {
    let imageUrl = req.query.url || req.query.src || '';
    
    if (!imageUrl) {
      return res.status(400).send('URL parameter required');
    }

    // Decodifica a URL
    imageUrl = decodeURIComponent(imageUrl);
    
    // Remove query parameters
    imageUrl = imageUrl.split('?')[0];
    
    // Remove barras iniciais
    imageUrl = imageUrl.replace(/^\/+/, '');
    
    // Lista de possíveis localizações
    const possiblePaths = [
      path.join(__dirname, imageUrl),
      path.join(__dirname, '_next', imageUrl),
      path.join(__dirname, '_next', imageUrl.replace(/^_next\//, '')),
    ];

    for (const filePath of possiblePaths) {
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        return res.sendFile(filePath);
      }
    }

    res.status(404).send('Image not found');
  } catch (error) {
    console.error('Erro ao servir imagem:', error);
    res.status(500).send('Error serving image');
  }
});

// ============================================
// MIDDLEWARE PARA SERVIR ARQUIVOS ESTÁTICOS
// ============================================

// Servir _next
app.use('/_next', express.static(path.join(__dirname, '_next'), {
  maxAge: '1d',
  etag: false,
  lastModified: true,
  setHeaders: (res, filePath) => {
    res.set('Cache-Control', 'public, max-age=86400');
  }
}));

// Servir raiz
app.use(express.static(path.join(__dirname), {
  maxAge: '1d',
  etag: false,
  lastModified: true,
  setHeaders: (res, filePath) => {
    res.set('Cache-Control', 'public, max-age=86400');
  }
}));

// ============================================
// ROTAS DE API
// ============================================

app.get('/api/valor', (req, res) => {
  res.json({
    taxas: {
      ted: { centavos: 4790 },
      tsa: { centavos: 2990 },
      tpe: { centavos: 1990 }
    },
    valorCentavos: 9770,
    descricao: "Taxa de Emissão de Documentos - DETRAN"
  });
});

app.post('/api/pagamento/criar', async (req, res) => {
  const { cpf, nome, email, valorCentavos } = req.body;
  
  console.log('📥 Recebendo requisição de pagamento:', { cpf, nome, email, valorCentavos });
  
  try {
    const payload = {
      amount: valorCentavos || 9770,
      paymentMethod: 'pix',
      pix: { expiresInDays: 1 },
      items: [{
        title: PAYSHARK_CONFIG.productTitle,
        unitPrice: valorCentavos || 9770,
        quantity: 1,
        tangible: false
      }],
      customer: {
        name: nome || 'Cliente',
        email: email || 'cliente@email.com',
        document: {
          number: cpf ? cpf.replace(/\D/g, '') : '00000000000',
          type: 'cpf'
        }
      },
      metadata: JSON.stringify({
        source: 'funil-dieta-banana',
        timestamp: new Date().toISOString()
      })
    };

    console.log('📤 Enviando para PayShark...');

    const response = await fetch(PAYSHARK_CONFIG.apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': getAuthHeader(),
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    
    console.log('📩 Resposta do PayShark:', data.id ? 'Sucesso' : 'Erro');

    if (response.ok && data.id) {
      res.json({
        success: true,
        transactionId: data.id.toString(),
        pixCode: data.pix?.qrcode || '',
        qrCode: data.pix?.qrcode || '',
        valorCentavos: data.amount,
        expiresAt: data.pix?.expirationDate || new Date(Date.now() + 86400000).toISOString(),
        status: data.status,
        paysharkData: data
      });
    } else {
      console.error('❌ Erro do PayShark:', data);
      res.status(400).json({
        success: false,
        error: data.message || 'Erro ao criar pagamento',
        details: data
      });
    }
  } catch (error) {
    console.error('❌ Erro na requisição:', error.message);
    res.status(500).json({
      success: false,
      error: 'Erro interno ao processar pagamento',
      details: error.message
    });
  }
});

app.post('/api/pagamento/verificar', async (req, res) => {
  const { transactionId } = req.body;
  
  console.log('🔍 Verificando pagamento:', transactionId);
  
  try {
    const response = await fetch(`${PAYSHARK_CONFIG.apiUrl}/${transactionId}`, {
      method: 'GET',
      headers: {
        'Authorization': getAuthHeader(),
        'Accept': 'application/json'
      }
    });

    const data = await response.json();
    
    if (response.ok) {
      const isPaid = data.status === 'paid' || data.status === 'approved';
      
      res.json({
        success: true,
        pago: isPaid,
        transactionId: transactionId,
        status: data.status,
        paidAmount: data.paidAmount,
        paysharkData: data
      });
    } else {
      res.status(400).json({
        success: false,
        error: data.message || 'Erro ao verificar pagamento',
        details: data
      });
    }
  } catch (error) {
    console.error('❌ Erro ao verificar pagamento:', error.message);
    res.status(500).json({
      success: false,
      error: 'Erro interno ao verificar pagamento',
      details: error.message
    });
  }
});

app.post('/api/upload-comprovante', (req, res) => {
  res.json({
    success: true,
    message: 'Comprovante recebido com sucesso'
  });
});

// ============================================
// ROTAS DE PÁGINAS HTML
// ============================================

const routes = [
  { path: '/', file: 'index.html' },
  { path: '/index', file: 'index.html' },
  { path: '/inicio', file: 'inicio.html' },
  { path: '/login', file: 'login.html' },
  { path: '/analise', file: 'analise.html' },
  { path: '/aplicativo', file: 'aplicativo.html' },
  { path: '/aulas', file: 'aulas.html' },
  { path: '/chat', file: 'chat.html' },
  { path: '/emissao', file: 'emissao.html' },
  { path: '/saiba-mais', file: 'saiba-mais.html' },
  { path: '/selecao-detran', file: 'selecao-detran.html' },
  { path: '/taxa', file: 'taxa.html' },
  { path: '/sucesso-b', file: 'index.html' }
];

routes.forEach(route => {
  app.get(route.path, (req, res) => {
    const filePath = path.join(__dirname, route.file);
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
    } else {
      res.status(404).send('Página não encontrada');
    }
  });
});

// ============================================
// TRATAMENTO DE 404 - FALLBACK
// ============================================
app.use((req, res) => {
  // Não logar para evitar spam
  res.status(404).sendFile(path.join(__dirname, 'index.html'));
});

// ============================================
// INICIAR SERVIDOR
// ============================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
  console.log(`\n🦈 PayShark Gateway configurado:`);
  console.log(`   ✓ Produto: ${PAYSHARK_CONFIG.productTitle}`);
  console.log(`   ✓ API URL: ${PAYSHARK_CONFIG.apiUrl}`);
  console.log(`\n📍 Rotas disponíveis:`);
  routes.forEach(route => {
    console.log(`   ✓ ${route.path}`);
  });
  console.log(`\n📡 APIs disponíveis:`);
  console.log(`   ✓ GET  /api/valor`);
  console.log(`   ✓ POST /api/pagamento/criar`);
  console.log(`   ✓ POST /api/pagamento/verificar`);
  console.log(`   ✓ POST /api/upload-comprovante`);
});
