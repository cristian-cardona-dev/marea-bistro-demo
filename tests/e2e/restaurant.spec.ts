import { test, expect } from '@playwright/test';

test('hero_con_frase_de_venta_y_reserva_visible', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Marea');
  await expect(page.getByText(/Arroces y cocina mediterránea en Ruzafa/)).toBeVisible();
  await expect(page.getByRole('link', { name: /Reservar mesa/i }).first()).toBeVisible();
  // Un solo aviso de demo, elegante y al principio.
  const disclosures = page.locator('[data-demo-disclosure]');
  await expect(disclosures).toHaveCount(1);
  await expect(disclosures.first()).toContainText(/ficticio/i);
  await expect(disclosures.first()).toBeInViewport();
});

test('navegacion_visible_y_carta_alcanzable', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  for (const name of [/Carta/i, /Galería/i, /Ubicación/i]) {
    await expect(page.locator('nav').getByRole('link', { name }).first()).toBeVisible();
  }
  await page.locator('nav').getByRole('link', { name: /Carta/i }).first().click();
  await expect(page.locator('#carta')).toBeInViewport();
  // La carta nunca queda lavada al llegar por ancla.
  const opacity = await page.locator('#carta').evaluate((el) => getComputedStyle(el).opacity);
  expect(opacity).toBe('1');
  // Precios en formato español y agua fuera de Vinos.
  await expect(page.locator('#carta')).toContainText('4,50');
  await expect(page.locator('#cat-vinos + ul')).not.toContainText('Agua mineral');
  await expect(page.locator('#carta')).toContainText(/Alérgenos:/);
  await expect(page.locator('#carta')).toContainText(/Menú del día/);
});

test('galeria_sin_archivo_ni_mercado_italiano', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#galeria')).toContainText('Así se ve Marea');
  await expect(page.locator('#galeria')).not.toContainText(/Archivo fotográfico|mercado italiano/i);
  expect(await page.locator('#galeria img').count()).toBeGreaterThanOrEqual(4);
});

test('reserva_alineada_con_horario_y_confirmacion_simulada', async ({ page }) => {
  await page.goto('/#reservas');
  // Lunes cerrado: buscar el próximo lunes.
  const monday = await page.evaluate(() => {
    const d = new Date(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
    return d.toISOString().split('T')[0];
  });
  await page.locator('#res-date').fill(monday);
  await expect(page.locator('#res-time')).toBeDisabled();
  await expect(page.getByText(/Los lunes cerramos/)).toBeVisible();
  // Domingo solo comidas.
  const sunday = await page.evaluate(() => {
    const d = new Date(); d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7));
    return d.toISOString().split('T')[0];
  });
  await page.locator('#res-date').fill(sunday);
  const options = await page.locator('#res-time option').allTextContents();
  expect(options.some((o) => o.startsWith('20:'))).toBe(false);
  expect(options).toContain('13:00');
  // Flujo completo con confirmación simulada y mailto honesto.
  await page.locator('#res-name').fill('Prueba');
  await page.locator('#res-email').fill('prueba@example.com');
  await page.locator('#res-phone').fill('+34 600 000 000');
  await page.locator('#res-time').selectOption('13:00');
  await page.getByRole('button', { name: /Ver cómo quedaría mi reserva/i }).click();
  await expect(page.getByText(/Así se vería tu confirmación/)).toBeVisible();
  const mailto = page.getByRole('link', { name: /Solicitar reserva por email/i });
  const href = await mailto.getAttribute('href');
  expect(href).toMatch(/^mailto:/);
  expect(decodeURIComponent(href ?? '')).toContain('no lo envía automáticamente');
});

test('horario_legible_y_como_llegar', async ({ page }) => {
  await page.goto('/#ubicacion');
  await expect(page.locator('#ubicacion')).toContainText('13:00–16:00 y 20:00–23:30');
  await expect(page.getByRole('link', { name: /Cómo llegar/i })).toBeVisible();
});

test('seo_ia_y_banda_geos', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  const ld = await page.locator('script[type="application/ld+json"]').textContent();
  const parsed = JSON.parse(ld ?? '{}');
  const types = JSON.stringify(parsed);
  expect(types).toContain('Restaurant');
  expect(types).toContain('FAQPage');
  expect(types).not.toContain('aggregateRating');
  await expect(page.getByText(/Web de demostración de GEOS Digital/)).toBeVisible();
  await expect(page.getByRole('link', { name: /Quiero una web así/i })).toBeVisible();
});

test('movil_sin_desbordamiento_y_barra_de_acciones', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
  await expect(page.locator('.mobile-action-bar')).toBeVisible();
  await expect(page.locator('.mobile-action-bar a')).toHaveCount(3);
});

test('parallax_hero_y_reduced_motion', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  expect(await page.locator('#hero [data-parallax]').count()).toBeGreaterThanOrEqual(3);
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.waitForTimeout(600);
  const transform = await page.locator('#hero-img').evaluate((el) => getComputedStyle(el).transform);
  expect(transform).not.toBe('none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#hero-img')).toBeVisible();
  await expect(page.locator('#carta')).toBeVisible();
});

test('hero_hd_sin_desvanecido_y_carta_hover_sutil', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const srcset = await page.locator('#hero-img').getAttribute('srcset');
  expect(srcset).toContain('marea-hero-hd-2240');
  // Sin desvanecido: carta y galería plenamente visibles al llegar por ancla.
  await page.goto('/#carta');
  for (const sel of ['#carta', '#galeria', 'footer']) {
    const opacity = await page.locator(sel).evaluate((el) => getComputedStyle(el).opacity);
    expect(opacity).toBe('1');
  }
  // Hover de la carta: velo apenas perceptible, texto sin cambios de color.
  const item = page.locator('.market-item').first();
  const before = await item.evaluate((el) => getComputedStyle(el).color);
  await item.hover();
  await page.waitForTimeout(450);
  const after = await item.evaluate((el) => ({
    color: getComputedStyle(el).color,
    bg: getComputedStyle(el).backgroundColor,
  }));
  expect(after.color).toBe(before);
  expect(after.bg).not.toBe('rgb(230, 235, 230)'); // ya no es el fondo claro tipo selección
});

test('carta_calida_y_fotos_encajadas_en_su_celda', async ({ page }) => {
  await page.goto('/#carta');
  // Fondo arena de la paleta única, no verde salvia.
  const bg = await page.locator('#carta').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg).toBe('rgb(234, 223, 201)');
  // Foto del plato destacado: cover y exactamente el tamaño de su celda.
  const dish = await page.locator('#carta .featured-dishes img').first().evaluate((img) => {
    const r = img.getBoundingClientRect();
    const p = img.parentElement!.getBoundingClientRect();
    return { fit: getComputedStyle(img).objectFit, dw: Math.abs(r.width - p.width), dh: Math.abs(r.height - p.height) };
  });
  expect(dish.fit).toBe('cover');
  expect(dish.dw).toBeLessThanOrEqual(1);
  expect(dish.dh).toBeLessThanOrEqual(1);
  // Galería: todas las fotos rellenan su celda uniforme 4/3 sin huecos.
  await page.goto('/#galeria');
  const cells = await page.locator('#galeria .gallery-cell').evaluateAll((els) =>
    els.map((cell) => {
      const img = cell.querySelector('img')!;
      const r = img.getBoundingClientRect();
      const p = cell.getBoundingClientRect();
      return { fit: getComputedStyle(img).objectFit, dw: Math.abs(r.width - p.width), dh: Math.abs(r.height - p.height), ratio: p.width / p.height };
    }),
  );
  expect(cells.length).toBeGreaterThanOrEqual(6);
  for (const c of cells) {
    expect(c.fit).toBe('cover');
    expect(c.dw).toBeLessThanOrEqual(1);
    expect(c.dh).toBeLessThanOrEqual(1);
    expect(Math.abs(c.ratio - 4 / 3)).toBeLessThan(0.02);
  }
});

test('paleta_unica_y_hero_simplificado', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  // Hero con lo esencial: nombre, frase, dos botones y una línea de contexto.
  const hero = page.locator('#hero');
  await expect(hero).not.toContainText(/Precio medio|WhatsApp|963/);
  await expect(hero.getByRole('link', { name: /Reservar mesa/i })).toBeVisible();
  await expect(hero.getByRole('link', { name: /Ver la carta/i })).toBeVisible();
  // Paleta única: marfil en sobre, arena en carta, petróleo en pie y banda demo.
  const bg = async (sel: string) => page.locator(sel).evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(await bg('#sobre-nosotros')).toBe('rgb(247, 241, 229)');
  expect(await bg('#carta')).toBe('rgb(234, 223, 201)');
  expect(await bg('footer')).toBe('rgb(23, 63, 58)');
  expect(await bg('[data-demo-disclosure]')).toBe('rgb(23, 63, 58)');
});
