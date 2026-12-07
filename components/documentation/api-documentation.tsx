'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clipboard,
  Copy,
  ExternalLink,
  Menu,
  Webhook,
  X,
} from '@/components/ui/hugeicons';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const sections = [
  { id: 'introduccion', label: 'Introducción' },
  { id: 'inicio-rapido', label: 'Inicio rápido' },
  { id: 'autenticacion', label: 'Autenticación' },
  { id: 'ejemplos', label: 'Ejemplos' },
  { id: 'endpoints', label: 'Endpoints' },
  { id: 'webhooks', label: 'Webhooks' },
  { id: 'errores', label: 'Errores y reintentos' },
  { id: 'produccion', label: 'Paso a producción' },
] as const;

const endpoints = [
  { method: 'GET', path: '/api/v1/external/balance', scope: 'balance', description: 'Consulta el saldo disponible para la credencial.' },
  { method: 'GET', path: '/api/v1/external/history', scope: 'history', description: 'Lista operaciones con paginación y filtros.' },
  { method: 'POST', path: '/api/v1/external/transfer', scope: 'transfer', description: 'Crea una transferencia operada por un gestor.' },
  { method: 'POST', path: '/api/v1/external/wallet-transfer', scope: 'transfer', description: 'Mueve saldo entre clientes FondosEG.' },
  { method: 'GET', path: '/api/v1/external/properties', scope: 'properties', description: 'Consulta las propiedades visibles.' },
  { method: 'GET', path: '/api/v1/external/rentals', scope: 'properties', description: 'Consulta contratos de alquiler.' },
  { method: 'GET · POST', path: '/api/v1/external/rental-payments', scope: 'payments', description: 'Consulta o inicia pagos de alquiler.' },
] as const;

const examples = {
  curl: `curl "https://fondoseg.com/api/v1/external/balance" \\
  -H "accept: application/json" \\
  -H "x-api-key: $FONDOSEG_API_KEY" \\
  -H "x-api-secret: $FONDOSEG_API_SECRET"`,
  typescript: `const response = await fetch(
  'https://fondoseg.com/api/v1/external/balance',
  {
    headers: {
      accept: 'application/json',
      'x-api-key': process.env.FONDOSEG_API_KEY,
      'x-api-secret': process.env.FONDOSEG_API_SECRET,
    },
  }
);

const result = await response.json();
if (!response.ok) throw new Error(result.error.message);

console.log(result.data.balance);`,
  javascript: `const response = await fetch(
  'https://fondoseg.com/api/v1/external/balance',
  {
    headers: {
      accept: 'application/json',
      'x-api-key': process.env.FONDOSEG_API_KEY,
      'x-api-secret': process.env.FONDOSEG_API_SECRET,
    },
  }
);

if (!response.ok) {
  throw new Error(\`FondosEG respondió ${'${response.status}'}\`);
}

const { data } = await response.json();
console.log(data.balance, data.currency);`,
  python: `import os
import requests

response = requests.get(
    "https://fondoseg.com/api/v1/external/balance",
    headers={
        "Accept": "application/json",
        "x-api-key": os.environ["FONDOSEG_API_KEY"],
        "x-api-secret": os.environ["FONDOSEG_API_SECRET"],
    },
    timeout=15,
)

response.raise_for_status()
data = response.json()["data"]
print(data["balance"], data["currency"])`,
  php: `<?php
$request = curl_init(
  'https://fondoseg.com/api/v1/external/balance'
);

curl_setopt_array($request, [
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_HTTPHEADER => [
    'accept: application/json',
    'x-api-key: ' . getenv('FONDOSEG_API_KEY'),
    'x-api-secret: ' . getenv('FONDOSEG_API_SECRET'),
  ],
]);

$result = curl_exec($request);
curl_close($request);`,
  java: `var client = java.net.http.HttpClient.newHttpClient();
var request = java.net.http.HttpRequest.newBuilder()
    .uri(java.net.URI.create(
        "https://fondoseg.com/api/v1/external/balance"
    ))
    .header("Accept", "application/json")
    .header("x-api-key", System.getenv("FONDOSEG_API_KEY"))
    .header("x-api-secret", System.getenv("FONDOSEG_API_SECRET"))
    .GET()
    .build();

var response = client.send(
    request,
    java.net.http.HttpResponse.BodyHandlers.ofString()
);

if (response.statusCode() >= 400) {
    throw new RuntimeException(response.body());
}
System.out.println(response.body());`,
  csharp: `using System.Net.Http.Headers;

using var client = new HttpClient();
client.DefaultRequestHeaders.Accept.Add(
    new MediaTypeWithQualityHeaderValue("application/json")
);
client.DefaultRequestHeaders.Add(
    "x-api-key", Environment.GetEnvironmentVariable("FONDOSEG_API_KEY")
);
client.DefaultRequestHeaders.Add(
    "x-api-secret", Environment.GetEnvironmentVariable("FONDOSEG_API_SECRET")
);

var response = await client.GetAsync(
    "https://fondoseg.com/api/v1/external/balance"
);
response.EnsureSuccessStatusCode();

var json = await response.Content.ReadAsStringAsync();
Console.WriteLine(json);`,
  go: `package main

import (
    "fmt"
    "io"
    "net/http"
    "os"
)

func main() {
    req, _ := http.NewRequest(
        http.MethodGet,
        "https://fondoseg.com/api/v1/external/balance",
        nil,
    )
    req.Header.Set("Accept", "application/json")
    req.Header.Set("x-api-key", os.Getenv("FONDOSEG_API_KEY"))
    req.Header.Set("x-api-secret", os.Getenv("FONDOSEG_API_SECRET"))

    response, err := http.DefaultClient.Do(req)
    if err != nil { panic(err) }
    defer response.Body.Close()

    body, _ := io.ReadAll(response.Body)
    fmt.Println(string(body))
}`,
  kotlin: `val client = java.net.http.HttpClient.newHttpClient()
val request = java.net.http.HttpRequest.newBuilder()
    .uri(java.net.URI.create(
        "https://fondoseg.com/api/v1/external/balance"
    ))
    .header("Accept", "application/json")
    .header("x-api-key", System.getenv("FONDOSEG_API_KEY"))
    .header("x-api-secret", System.getenv("FONDOSEG_API_SECRET"))
    .GET()
    .build()

val response = client.send(
    request,
    java.net.http.HttpResponse.BodyHandlers.ofString()
)
check(response.statusCode() < 400) { response.body() }
println(response.body())`,
  swift: `import Foundation

let url = URL(
  string: "https://fondoseg.com/api/v1/external/balance"
)!
var request = URLRequest(url: url)
request.setValue("application/json", forHTTPHeaderField: "Accept")
request.setValue(
  ProcessInfo.processInfo.environment["FONDOSEG_API_KEY"],
  forHTTPHeaderField: "x-api-key"
)
request.setValue(
  ProcessInfo.processInfo.environment["FONDOSEG_API_SECRET"],
  forHTTPHeaderField: "x-api-secret"
)

let (data, response) = try await URLSession.shared.data(for: request)
guard let http = response as? HTTPURLResponse,
      (200..<300).contains(http.statusCode) else {
  throw URLError(.badServerResponse)
}
print(String(decoding: data, as: UTF8.self))`,
  dart: `import 'dart:io';
import 'package:http/http.dart' as http;

Future<void> main() async {
  final response = await http.get(
    Uri.parse('https://fondoseg.com/api/v1/external/balance'),
    headers: {
      'Accept': 'application/json',
      'x-api-key': Platform.environment['FONDOSEG_API_KEY']!,
      'x-api-secret': Platform.environment['FONDOSEG_API_SECRET']!,
    },
  );

  if (response.statusCode >= 400) {
    throw HttpException(response.body);
  }
  print(response.body);
}`,
  ruby: `require 'net/http'
require 'json'

uri = URI('https://fondoseg.com/api/v1/external/balance')
request = Net::HTTP::Get.new(uri)
request['Accept'] = 'application/json'
request['x-api-key'] = ENV.fetch('FONDOSEG_API_KEY')
request['x-api-secret'] = ENV.fetch('FONDOSEG_API_SECRET')

response = Net::HTTP.start(
  uri.hostname,
  uri.port,
  use_ssl: true
) { |http| http.request(request) }

raise response.body unless response.is_a?(Net::HTTPSuccess)
puts JSON.parse(response.body).dig('data', 'balance')`,
  rust: `use reqwest::header::{HeaderMap, HeaderValue, ACCEPT};

#[tokio::main]
async fn main() -> Result<(), reqwest::Error> {
    let mut headers = HeaderMap::new();
    headers.insert(ACCEPT, HeaderValue::from_static("application/json"));
    headers.insert(
        "x-api-key",
        HeaderValue::from_str(&std::env::var("FONDOSEG_API_KEY").unwrap()).unwrap(),
    );
    headers.insert(
        "x-api-secret",
        HeaderValue::from_str(&std::env::var("FONDOSEG_API_SECRET").unwrap()).unwrap(),
    );

    let response = reqwest::Client::new()
        .get("https://fondoseg.com/api/v1/external/balance")
        .headers(headers)
        .send()
        .await?
        .error_for_status()?;

    println!("{}", response.text().await?);
    Ok(())
}`,
};

const exampleLabels: Record<keyof typeof examples, string> = {
  curl: 'cURL',
  typescript: 'TypeScript',
  javascript: 'JavaScript',
  python: 'Python',
  php: 'PHP',
  java: 'Java',
  csharp: 'C#',
  go: 'Go',
  kotlin: 'Kotlin',
  swift: 'Swift',
  dart: 'Dart',
  ruby: 'Ruby',
  rust: 'Rust',
};

const exampleFiles: Record<keyof typeof examples, string> = {
  curl: 'Terminal',
  typescript: 'server.ts',
  javascript: 'server.js',
  python: 'balance.py',
  php: 'balance.php',
  java: 'BalanceExample.java',
  csharp: 'Program.cs',
  go: 'main.go',
  kotlin: 'BalanceExample.kt',
  swift: 'BalanceExample.swift',
  dart: 'balance.dart',
  ruby: 'balance.rb',
  rust: 'main.rs',
};

const transferExample = `const response = await fetch(
  'https://fondoseg.com/api/v1/external/transfer',
  {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.FONDOSEG_API_KEY,
      'x-api-secret': process.env.FONDOSEG_API_SECRET,
      'idempotency-key': crypto.randomUUID(),
    },
    body: JSON.stringify({
      sender_name: 'Cliente origen',
      sender_phone: '+240222000000',
      receiver_name: 'Cliente destino',
      receiver_phone: '+240222111111',
      destination_city: 'Malabo',
      amount: 25000,
      currency: 'XAF',
    }),
  }
);`;

function CodeBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="public-card public-card--nested overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          {label && <span className="ml-2 text-xs font-semibold text-slate-400">{label}</span>}
        </div>
        <button type="button" onClick={copy} className="flex min-h-9 items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted-foreground transition hover:bg-accent hover:text-foreground">
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
      <pre className="overflow-x-auto p-5 text-[13px] leading-6 text-slate-200"><code>{code}</code></pre>
    </div>
  );
}

function SectionTitle({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <div className="documentation-section-heading mb-8 max-w-3xl">
      <p className="lp-chip lp-chip--cream">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{title}</h2>
      <p className="mt-4 text-base font-medium leading-7 text-muted-foreground">{children}</p>
    </div>
  );
}

export function ApiDocumentation() {
  const [language, setLanguage] = useState<keyof typeof examples>('typescript');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuToggleRef = useRef<HTMLButtonElement>(null);

  // El menú móvil es una capa sobre la página: se cierra con Escape (y el
  // foco vuelve al botón que lo abrió), bloquea el scroll del documento
  // mientras está abierto y se cierra solo si la ventana pasa a escritorio,
  // donde la barra lateral ya está siempre visible.
  useEffect(() => {
    if (!mobileNavOpen) return;

    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileNavOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMobileNavOpen(false);
      menuToggleRef.current?.focus();
    };

    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    desktop.addEventListener('change', closeOnDesktop);

    return () => {
      document.documentElement.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      desktop.removeEventListener('change', closeOnDesktop);
    };
  }, [mobileNavOpen]);

  return (
    <div className="documentation-page">
      <div className="documentation-index-bar">
        <Button
          ref={menuToggleRef}
          variant="outline"
          size="sm"
          type="button"
          onClick={() => setMobileNavOpen(!mobileNavOpen)}
          aria-expanded={mobileNavOpen}
          aria-controls="documentation-sidebar"
        >
          {mobileNavOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          {mobileNavOpen ? 'Cerrar índice' : 'Índice de la documentación'}
        </Button>
      </div>

      <section id="introduccion" className="lp-hero">
        <div className="lp-hero-grid" aria-hidden="true"><i /><i /><i /></div>
        <div className="lp-hero-inner">
          <span className="lp-chip lp-chip--cream">FondosEG API v1</span>
          <div className="lp-hero-headline documentation-headline">
            <h1>Integra pagos y transferencias con la API de FondosEG.</h1>
          </div>
          <p className="lp-hero-lead">Conecta tu backend para consultar saldos, mover dinero, gestionar alquileres y recibir eventos en tiempo real. Empieza en el entorno de pruebas y pasa a producción cuando tengas lista la integración.</p>
          <div className="documentation-hero-actions">
            <Link className="lp-btn lp-btn--brand gap-2" href="#inicio-rapido">Empezar a integrar <ArrowRight aria-hidden="true" className="size-4" /></Link>
            <Link className="lp-btn lp-btn--ink gap-2" href="/api/docs/openapi.json" target="_blank">Ver OpenAPI <ExternalLink aria-hidden="true" className="size-4" /></Link>
          </div>
          <div className="lp-hero-card documentation-terminal">
            <div className="lp-hero-card-back" aria-hidden="true" />
            <div className="lp-hero-card-front">
              <CodeBlock label="Consultar saldo · cURL" code={examples.curl} />
              <div className="lp-hero-card-foot">
                <p>Prueba una solicitud desde tu terminal.</p>
                <Link className="lp-btn lp-btn--ghost lp-btn--sm" href="/developers-portal">Obtener credenciales</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="documentation-proof">
        <ul className="lp-shell">
          {[
            ['REST + JSON', 'Interfaz estándar para tu backend'],
            ['Entorno test', 'Prueba sin mover dinero real'],
            ['Webhooks HMAC', 'Verifica la firma de cada evento'],
          ].map(([title, detail]) => (
            <li key={title}><strong>{title}</strong><span>{detail}</span></li>
          ))}
        </ul>
      </div>

      <div className="lp-shell documentation-layout">
        {mobileNavOpen && (
          <div className="documentation-backdrop" aria-hidden="true" onClick={() => setMobileNavOpen(false)} />
        )}
        <aside id="documentation-sidebar" className={cn('documentation-sidebar px-5 py-7', mobileNavOpen && 'is-open')}>
          <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-[0.36em] text-muted-foreground">Guía de integración</p>
          <nav aria-label="Índice de la documentación" className="space-y-1">
            {sections.map((section) => (
              <a key={section.id} href={`#${section.id}`} onClick={() => setMobileNavOpen(false)} className="group flex min-h-11 items-center justify-between rounded-xl px-3 py-2.5 text-[15px] font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground">
                {section.label}<ChevronRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" />
              </a>
            ))}
          </nav>
          <div className="public-card public-card--nested mt-5 p-5">
            <span className="public-icon-tile"><BookOpen /></span>
            <p className="mt-5 text-base font-semibold text-foreground">Referencia completa</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Especificación OpenAPI 3.1 lista para Postman, Insomnia o generación de clientes.</p>
            <Link href="/api/docs/openapi.json" target="_blank" className="documentation-accent mt-5 flex min-h-11 items-center gap-1.5 text-sm font-semibold">Abrir OpenAPI <ExternalLink className="h-3.5 w-3.5" /></Link>
          </div>
        </aside>

        <div className="documentation-sections min-w-0">
          <section id="inicio-rapido" className="px-2 py-16 sm:px-10 lg:py-20">
            <SectionTitle eyebrow="Inicio rápido" title="Tu primera petición en cuatro pasos">La ruta recomendada separa credenciales, servidor y entornos desde el primer día.</SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              {[
                ['01', 'Crea una credencial', 'Regístrate en el portal y genera una clave en el entorno test con los permisos mínimos necesarios.'],
                ['02', 'Guarda el secreto', 'Conserva API key y secret en variables del servidor. El secret solo se muestra una vez.'],
                ['03', 'Llama desde tu backend', 'Envía los headers de autenticación desde una función o API propia, nunca desde el navegador.'],
                ['04', 'Valida y despliega', 'Prueba idempotencia, errores y webhooks antes de solicitar credenciales de producción.'],
              ].map(([number, title, detail]) => (
                <div key={number} className="public-card p-6">
                  <span className="block text-right text-3xl font-semibold text-white/25">{number}</span>
                  <h3 className="mt-3 text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{detail}</p>
                </div>
              ))}
            </div>
          </section>

          <section id="autenticacion" className="px-2 py-16 sm:px-10 lg:py-20">
            <SectionTitle eyebrow="Autenticación" title="Credenciales solo en el servidor">Cada request usa una API key identificable y un secret privado. Asigna una credencial distinta a cada aplicación y entorno.</SectionTitle>
            <div className="grid gap-6 xl:grid-cols-[1fr_1.1fr]">
              <div className="space-y-3">
                {[
                  ['x-api-key', 'Identifica la aplicación y sus permisos.'],
                  ['x-api-secret', 'Autentica la petición. Nunca debe llegar al cliente.'],
                  ['idempotency-key', 'UUID único para cada POST que mueve dinero.'],
                  ['content-type', 'Usa application/json cuando envíes un body.'],
                ].map(([name, detail]) => <div key={name} className="public-inset p-4"><code className="documentation-accent text-sm font-bold">{name}</code><p className="mt-1 text-sm text-muted-foreground">{detail}</p></div>)}
              </div>
              <CodeBlock label=".env" code={`FONDOSEG_API_KEY=sk_test_••••••••\nFONDOSEG_API_SECRET=secret_••••••••\nFONDOSEG_BASE_URL=https://fondoseg.com`} />
            </div>
            <div className="mt-6 rounded-2xl border border-amber-500/20 bg-amber-500/10 p-5 text-sm leading-6 text-amber-900 dark:text-amber-200"><strong>Importante:</strong> no incluyas las credenciales en React, Flutter, aplicaciones móviles, repositorios, analytics o logs. Tu app llama a tu backend y tu backend llama a FondosEG.</div>
          </section>

          <section id="ejemplos" className="px-2 py-16 sm:px-10 lg:py-20">
            <SectionTitle eyebrow="Ejemplos" title="Consulta un saldo en minutos">La respuesta mantiene la misma estructura en pruebas y producción; el entorno test añade <code className="rounded bg-muted px-1.5 py-0.5 text-sm">sandbox: true</code>.</SectionTitle>
            <div className="documentation-tabs" role="group" aria-label="Lenguaje del ejemplo">
              {(Object.keys(examples) as (keyof typeof examples)[]).map((item) => <button key={item} type="button" aria-pressed={language === item} onClick={() => setLanguage(item)} className="documentation-tab">{exampleLabels[item]}</button>)}
            </div>
            <CodeBlock label={exampleFiles[language]} code={examples[language]} />
            <h3 className="mt-10 text-xl font-semibold">Crear una transferencia idempotente</h3>
            <p className="mb-4 mt-2 text-sm leading-6 text-muted-foreground">Si la red falla, reintenta con la misma <code>idempotency-key</code>. FondosEG devolverá el resultado original sin duplicar el movimiento.</p>
            <CodeBlock label="transfer.ts" code={transferExample} />
          </section>

          <section id="endpoints" className="px-2 py-16 sm:px-10 lg:py-20">
            <SectionTitle eyebrow="Referencia" title="Endpoints disponibles">Todos los endpoints públicos están versionados bajo <code className="rounded bg-muted px-1.5 py-0.5 text-sm">/api/v1/external</code>.</SectionTitle>
            <div className="public-card overflow-hidden">
              {endpoints.map((endpoint, index) => <div key={endpoint.path} className={cn('grid gap-3 p-5 xl:grid-cols-[76px_minmax(0,1fr)_110px_minmax(0,1.2fr)] xl:items-center', index && 'border-t border-border')}><span className={cn('documentation-method', !endpoint.method.startsWith('GET') && 'is-write')}>{endpoint.method}</span><code className="overflow-x-auto text-sm font-bold">{endpoint.path}</code><span className="w-fit rounded-full bg-muted px-2.5 py-1 text-[11px] font-bold text-muted-foreground">{endpoint.scope}</span><p className="text-sm leading-5 text-muted-foreground">{endpoint.description}</p></div>)}
            </div>
          </section>

          <section id="webhooks" className="px-2 py-16 sm:px-10 lg:py-20">
            <SectionTitle eyebrow="Eventos" title="Webhooks firmados, estados al instante">Configura una URL HTTPS desde tu consola. Verifica la firma sobre el body sin modificar antes de procesar cualquier evento.</SectionTitle>
            <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
              <div className="space-y-3">{['transfer.created', 'transfer.paid_out', 'wallet_transfer.confirmed', 'rental_payment.updated'].map(event => <div key={event} className="public-inset flex items-center gap-3 p-4"><Webhook className="documentation-accent h-4 w-4" /><code className="text-sm font-bold">{event}</code></div>)}</div>
              <CodeBlock label="webhook.ts" code={`const rawBody = await request.text();
const timestamp = request.headers.get(
'x-fondoseg-webhook-timestamp'
);
const signature = request.headers.get(
'x-fondoseg-webhook-signature'
);

// HMAC SHA-256 de \`${'${timestamp}.${rawBody}'}\`
// con FONDOSEG_WEBHOOK_SECRET.
// Compara firmas en tiempo constante y deduplica
// por X-FondosEG-Webhook-Id.`} />
            </div>
          </section>

          <section id="errores" className="px-2 py-16 sm:px-10 lg:py-20">
            <SectionTitle eyebrow="Resiliencia" title="Errores predecibles y trazables">Guarda siempre el <code className="rounded bg-muted px-1.5 py-0.5 text-sm">x-request-id</code>; es la referencia que permite seguir una operación de extremo a extremo.</SectionTitle>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[
              ['400', 'validation_error', 'Corrige el payload; no reintentes automáticamente.'], ['401', 'invalid_credentials', 'Revisa key, secret y estado de la credencial.'], ['403', 'permission_denied', 'La clave no tiene el scope o rol requerido.'], ['409', 'idempotency_conflict', 'La misma clave se usó con otro payload.'], ['429', 'rate_limit_exceeded', 'Respeta retry-after y usa backoff exponencial.'], ['5xx', 'internal_error', 'Reintenta con backoff y la misma idempotency-key.']
            ].map(([status, code, detail]) => <div key={status} className="public-card public-card--nested p-5"><span className="text-2xl font-semibold">{status}</span><code className="documentation-accent mt-3 block text-xs font-bold">{code}</code><p className="mt-2 text-sm leading-5 text-muted-foreground">{detail}</p></div>)}</div>
          </section>

          <section id="produccion" className="px-2 py-16 sm:px-10 lg:py-20">
            <SectionTitle eyebrow="Go live" title="Checklist antes de producción">Completa estas verificaciones con credenciales test. Después crea una clave production separada y cambia únicamente las variables del servidor.</SectionTitle>
            <div className="grid gap-3 md:grid-cols-2">{[
              'Credenciales separadas para test y producción.', 'Secrets almacenados en un gestor seguro.', 'Idempotencia probada en todas las operaciones monetarias.', 'Reintentos limitados con backoff para 429 y 5xx.', 'Firmas y deduplicación de webhooks verificadas.', 'Logs con request ID, status y latencia, sin datos sensibles.'
            ].map(item => <div key={item} className="public-inset flex items-start gap-3 p-4"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" /><p className="text-sm font-semibold leading-6">{item}</p></div>)}</div>
            <div className="documentation-next-step mt-10 p-7 sm:p-9">
              <h3 className="text-2xl font-semibold tracking-tight">¿Listo para construir?</h3>
              <p className="mt-2 max-w-2xl text-sm leading-6">Crea tu cuenta de desarrollador, genera una credencial test y realiza tu primera petición. La referencia OpenAPI está disponible para automatizar el resto.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link className="lp-btn lp-btn--brand gap-2" href="/developers-portal/register">Crear cuenta <ArrowRight aria-hidden="true" className="size-4" /></Link>
                <Link className="lp-btn lp-btn--cream gap-2" href="/api/docs/openapi.json" target="_blank"><Clipboard aria-hidden="true" className="size-4" /> OpenAPI JSON</Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
