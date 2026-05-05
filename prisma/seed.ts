import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

function generatePassword(): string {
  return crypto.randomBytes(10).toString("base64url").slice(0, 14);
}

async function main(): Promise<void> {
  console.info("🌱 Iniciando seed do banco de dados...");

  // ─── Categorias ─────────────────────────────────────────────────────────────
  const categorias = await Promise.all([
    prisma.categoria.upsert({
      where: { id: "cat-espetinhos" },
      update: {},
      create: { id: "cat-espetinhos", nome: "Espetinhos", ordem: 1, ativa: true },
    }),
    prisma.categoria.upsert({
      where: { id: "cat-acompanhamentos" },
      update: {},
      create: { id: "cat-acompanhamentos", nome: "Acompanhamentos", ordem: 2, ativa: true },
    }),
    prisma.categoria.upsert({
      where: { id: "cat-bebidas" },
      update: {},
      create: { id: "cat-bebidas", nome: "Bebidas", ordem: 3, ativa: true },
    }),
    prisma.categoria.upsert({
      where: { id: "cat-combos" },
      update: {},
      create: { id: "cat-combos", nome: "Combos", ordem: 4, ativa: true },
    }),
    prisma.categoria.upsert({
      where: { id: "cat-sobremesas" },
      update: {},
      create: { id: "cat-sobremesas", nome: "Sobremesas", ordem: 5, ativa: true },
    }),
  ]);

  console.info(`✅ ${categorias.length} categorias criadas/atualizadas`);

  // ─── Produtos ───────────────────────────────────────────────────────────────
  const produtos = [
    // Espetinhos
    {
      id: "prod-espeto-carne",
      nome: "Espetinho de Carne Bovina",
      descricao: "Espetinho grelhado no carvão, temperado com sal grosso",
      categoriaId: "cat-espetinhos",
      precoCentavos: 500,
    },
    {
      id: "prod-espeto-frango",
      nome: "Espetinho de Frango",
      descricao: "Frango marinado e grelhado no carvão",
      categoriaId: "cat-espetinhos",
      precoCentavos: 500,
    },
    {
      id: "prod-espeto-coracao",
      nome: "Espetinho de Coração",
      descricao: "Coração de frango grelhado, crocante por fora e macio por dentro",
      categoriaId: "cat-espetinhos",
      precoCentavos: 400,
    },
    {
      id: "prod-espeto-linguica",
      nome: "Espetinho de Linguiça",
      descricao: "Linguiça toscana artesanal grelhada",
      categoriaId: "cat-espetinhos",
      precoCentavos: 450,
    },
    {
      id: "prod-espeto-frango-queijo",
      nome: "Espetinho Frango com Queijo",
      descricao: "Frango grelhado com queijo coalho derretido",
      categoriaId: "cat-espetinhos",
      precoCentavos: 600,
    },
    {
      id: "prod-espeto-misto",
      nome: "Espetinho Misto",
      descricao: "Alternado: carne bovina e frango grelhados",
      categoriaId: "cat-espetinhos",
      precoCentavos: 550,
    },
    // Acompanhamentos
    {
      id: "prod-farofa",
      nome: "Farofa Temperada",
      descricao: "Farofa de mandioca temperada com bacon e cebolinha",
      categoriaId: "cat-acompanhamentos",
      precoCentavos: 300,
    },
    {
      id: "prod-vinagrete",
      nome: "Vinagrete",
      descricao: "Vinagrete fresco de tomate, cebola e pimentão",
      categoriaId: "cat-acompanhamentos",
      precoCentavos: 250,
    },
    {
      id: "prod-mandioca",
      nome: "Mandioca Frita",
      descricao: "Mandioca macaxeira frita, crocante e macia, porção 300g",
      categoriaId: "cat-acompanhamentos",
      precoCentavos: 800,
    },
    {
      id: "prod-arroz",
      nome: "Arroz Branco",
      descricao: "Arroz branco cozido, porção individual",
      categoriaId: "cat-acompanhamentos",
      precoCentavos: 500,
    },
    // Bebidas
    {
      id: "prod-refri-2l",
      nome: "Refrigerante 2L",
      descricao: "Coca-Cola, Guaraná Antarctica ou Fanta Laranja",
      categoriaId: "cat-bebidas",
      precoCentavos: 1200,
    },
    {
      id: "prod-suco-cupuacu",
      nome: "Suco de Cupuaçu 300ml",
      descricao: "Suco natural de cupuaçu, fruta típica da Amazônia",
      categoriaId: "cat-bebidas",
      precoCentavos: 600,
    },
    {
      id: "prod-suco-acai",
      nome: "Suco de Açaí 300ml",
      descricao: "Suco de açaí da região, sem adição de xarope",
      categoriaId: "cat-bebidas",
      precoCentavos: 700,
    },
    {
      id: "prod-cerveja",
      nome: "Cerveja Long Neck",
      descricao: "Cerveja gelada 355ml — Brahma, Skol ou Itaipava",
      categoriaId: "cat-bebidas",
      precoCentavos: 800,
    },
    {
      id: "prod-agua",
      nome: "Água Mineral 500ml",
      descricao: "Água mineral sem gás",
      categoriaId: "cat-bebidas",
      precoCentavos: 300,
    },
    {
      id: "prod-refri-lata",
      nome: "Refrigerante Lata 350ml",
      descricao: "Coca-Cola, Guaraná ou Sprite",
      categoriaId: "cat-bebidas",
      precoCentavos: 500,
    },
    // Combos
    {
      id: "prod-combo-paulinho",
      nome: "Combo do Paulinho",
      descricao:
        "6 espetinhos à escolha + 1 porção de mandioca frita + 1 refrigerante 2L. O favorito da casa!",
      categoriaId: "cat-combos",
      precoCentavos: 3500,
    },
    {
      id: "prod-combo-familia",
      nome: "Combo Família",
      descricao:
        "12 espetinhos à escolha + 2 porções de mandioca + 1 refrigerante 2L + 1 farofa temperada",
      categoriaId: "cat-combos",
      precoCentavos: 6500,
    },
    // Sobremesas
    {
      id: "prod-brigadeiro",
      nome: "Brigadeiro de Cupuaçu",
      descricao: "Brigadeiro artesanal com recheio de cupuaçu, unidade",
      categoriaId: "cat-sobremesas",
      precoCentavos: 350,
    },
    {
      id: "prod-pucca",
      nome: "Pé de Moleque",
      descricao: "Pé de moleque artesanal com amendoim da região, pacotinho",
      categoriaId: "cat-sobremesas",
      precoCentavos: 300,
    },
  ];

  for (const p of produtos) {
    await prisma.produto.upsert({
      where: { id: p.id },
      update: {},
      create: { ...p, disponivel: true },
    });
  }

  console.info(`✅ ${produtos.length} produtos criados/atualizados`);

  // ─── Usuário Admin ──────────────────────────────────────────────────────────
  const existingAdmin = await prisma.user.findUnique({
    where: { email: "paulinho@sischurras.local" },
  });

  if (!existingAdmin) {
    const plainPassword = generatePassword();
    const senhaHash = await bcrypt.hash(plainPassword, 12);

    await prisma.user.create({
      data: {
        id: "user-admin-paulinho",
        nome: "Paulinho",
        email: "paulinho@sischurras.local",
        senhaHash,
        role: Role.ADMIN,
        ativo: true,
        primeiroLogin: true,
      },
    });

    console.info("╔══════════════════════════════════════════════════╗");
    console.info("║           CREDENCIAIS DO ADMIN CRIADAS           ║");
    console.info("╠══════════════════════════════════════════════════╣");
    console.info(`║  Email: paulinho@sischurras.local                ║`);
    console.info(`║  Senha: ${plainPassword.padEnd(40, " ")}║`);
    console.info("╠══════════════════════════════════════════════════╣");
    console.info("║  ⚠️  Guarde esta senha! Não será exibida         ║");
    console.info("║  novamente. Troca obrigatória no primeiro login. ║");
    console.info("╚══════════════════════════════════════════════════╝");
  } else {
    console.info("ℹ️  Usuário admin já existe, pulando criação.");
  }

  console.info("✅ Seed concluído com sucesso!");
}

main()
  .catch((e) => {
    console.error("❌ Erro no seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
