# Licencias necesarias y revisión de los Términos y la Política de privacidad (CEMAC, BEAC, COBAC)

| | |
| --- | --- |
| **Estado** | Borrador para revisión de la asesoría jurídica local |
| **Fecha** | 8 de diciembre de 2026 |
| **Textos revisados** | `lib/legal-content.ts`: Términos y condiciones, Política de privacidad, Política de cookies y Marco de cumplimiento (vigentes desde el 2 de julio de 2026) |
| **Documento relacionado** | [Cumplimiento normativo CEMAC-BEAC-OHADA](Cumplimiento%20Normativo%20CEMAC-BEAC-OHADA.md): plan técnico y vía del socio autorizado |

> **Aviso.** Este análisis se ha preparado con ayuda de IA a partir del código, de los textos legales de la app y de fuentes públicas. No es asesoramiento jurídico. Varias normas solo se han podido consultar mediante resúmenes o comentarios, lo que se indica en cada caso. Las conclusiones deben confirmarse con un abogado de Guinea Ecuatorial antes de operar con dinero real.

---

## 1. Conclusión

1. **Lo que hace FondosEG es un servicio de pago regulado.** La app guarda saldos de clientes en billeteras, transfiere dinero entre ellas, cobra alquileres por cuenta de propietarios y ofrece una API de cobros y transferencias. En la CEMAC, todo eso son servicios de pago del Reglamento 04/18. Prestarlos exige una **licencia (agrément) de prestador de servicios de pago**: la otorga el Ministerio de Hacienda de Guinea Ecuatorial con el **dictamen conforme de la COBAC**.
2. **Hay dos formas de cumplir:**
   - **Vía A, licencia propia:** constituir un **establecimiento de pago**, con un capital mínimo de **500 millones de FCFA** y supervisión de la COBAC.
   - **Vía B, socio autorizado (la elegida en el plan anterior):** operar como **distribuidor o socio técnico** de un banco o establecimiento de pago autorizado. FondosEG no necesita entonces la licencia de pago, pero sí otras autorizaciones (sección 3).
3. **Los textos legales actuales no bastan para ninguna de las dos vías.** Dicen que FondosEG «no es por sí mismo» una entidad autorizada, pero no nombran al proveedor autorizado que ejecuta las operaciones. Además, la app liquida los saldos en su propia base de datos. Hay que:
   - nombrar al operador y al socio, con su número de licencia;
   - corregir varias cláusulas de protección del consumidor;
   - cambiar los proveedores que aparecen en la Política de privacidad: la app usa **Clerk** para iniciar sesión, no Supabase.

---

## 2. Marco aplicable

| Norma | Qué regula | Afecta a | Fuente consultada |
| --- | --- | --- | --- |
| **Reglamento 04/18/CEMAC/UMAC/COBAC** (21-12-2018) | Servicios de pago: licencia, distribuidores, contrato con el cliente, fondos de clientes, publicidad, sanciones | Términos §2, §5, §6, §10, §14 | Texto original (BEAC) |
| **COBAC R-2019/01** | Procedimiento de licencia y cambios de situación de los prestadores de pago | Licencia | Secundaria |
| **COBAC R-2019/02** | Normas prudenciales de los establecimientos de pago (capital mínimo de 500 M FCFA, art. 2) | Vía A | Texto publicado (cesttoutdroit) |
| **Reglamento 01/20/CEMAC/UMAC/COBAC** (3-7-2020, vigente desde el 1-1-2021) | Protección del consumidor de productos y servicios bancarios: información, contrato, reclamaciones (arts. 34–35) y mediación | Términos §6, §10, §11, §13 | Secundaria |
| **COBAC R-2020/04, R-2020/05 y R-2020/06** | Servicio bancario mínimo; obligaciones propias de los servicios de pago (autenticación, consentimiento, ejecución, seguridad de los instrumentos); tramitación de reclamaciones | Términos §5, §11, §13 | Secundaria |
| **Reglamento 03/16/CEMAC/UMAC/CM** | Sistemas, medios e incidentes de pago | Términos §5 | Citado en la app; no consultado |
| **Reglamento 02/18/CEMAC/UMAC/CM** | Régimen de cambios: pagos con el exterior solo a través de intermediarios autorizados; declaración de transferencias de más de 100 M FCFA | Términos §7 (Revolut) | Texto original (BEAC) |
| **Reglamento 02/24/CEMAC/UMAC/CM** (20-12-2024) | Prevención del blanqueo y de la financiación del terrorismo; sustituye al de 2016 | Términos §4, §9; Privacidad §4, §8 | Secundaria |
| **Reglamento 04/24/CEMAC/UMAC/CM** | Sanciones financieras selectivas (congelación de activos) | Términos §4 | Secundaria |
| **COBAC R-2023/01** (vigente desde el 1-7-2024) | Diligencias antiblanqueo de las entidades supervisadas, incluidos los establecimientos de pago | KYC | Secundaria |
| **COBAC R-2024/01** | Riesgo informático y ciberseguridad | Privacidad §9 | Secundaria |
| **Ley 1/2016 de Guinea Ecuatorial** (22-7-2016) | Protección de datos personales; crea el Órgano Rector, todavía no operativo según los rastreadores | Política de privacidad | Secundaria |
| **Actos Uniformes de OHADA** | Sociedad mercantil, registro mercantil (RCCM) y contabilidad | Identificación del operador | Resúmenes de OHADA |

---

## 3. Licencias y autorizaciones que hay que obtener

### 3.1 Comunes a las dos vías

| # | Autorización o trámite | Ante quién | Por qué | Estado en el repositorio |
| --- | --- | --- | --- | --- |
| 1 | **Constituir la sociedad operadora** e inscribirla en el **RCCM** | Registro mercantil de Guinea Ecuatorial (OHADA) | Los Términos (§14) y la Privacidad (§1) remiten a «la entidad operadora», pero no está identificada | No consta |
| 2 | **Alta fiscal** y contabilidad conforme a OHADA | Hacienda de Guinea Ecuatorial | Obligación mercantil y requisito para cualquier contrato con un socio | No consta |
| 3 | **Política antiblanqueo y responsable de cumplimiento**, con registro como sujeto obligado o, en la vía B, integración en el programa del socio | ANIF de Guinea Ecuatorial y COBAC | Reg. 02/24 y R-2023/01: identificar al cliente, vigilar operaciones, declarar sospechas, conservar 10 años | Solo hay textos generales |
| 4 | **Autorización del regulador de telecomunicaciones** si el servicio se presta por móvil (SMS, USSD o app) | ORTEL | Art. 26 del Reg. 04/18. La app envía códigos y avisos por SMS con Twilio | No consta; **confirmar con el abogado si aplica** |
| 5 | **Cumplimiento de la Ley 1/2016**: responsable identificado, información, base de cada tratamiento y transferencias internacionales | Órgano Rector (no operativo) | Los datos se alojan en proveedores de fuera de la CEMAC | Parcial |

### 3.2 Vía A: licencia propia como establecimiento de pago

| # | Licencia o requisito | Ante quién | Base |
| --- | --- | --- | --- |
| A1 | **Licencia de establecimiento de pago** | Ministerio de Hacienda de Guinea Ecuatorial, con dictamen conforme de la COBAC | Reg. 04/18, art. 23; R-2019/01 |
| A2 | **Capital mínimo desembolsado de 500 M FCFA** y normas prudenciales | COBAC | R-2019/02, art. 2 |
| A3 | **Aprobación de los directivos** y nombramiento de un **comisario de cuentas** | COBAC | Reg. 04/18, art. 23 |
| A4 | **Cuenta de fondos de clientes separada** (cantonnement) en un banco de la CEMAC, con los fondos depositados como tarde el día siguiente | Banco de la CEMAC | Reg. 04/18, arts. 24 y 52–54 |
| A5 | **Dictamen de la BEAC sobre la plataforma técnica** | BEAC | Reg. 04/18, arts. 25–27 |
| A6 | **Adhesión a GIMAC** para la interoperabilidad (GIMACPAY), con el patrocinio de un banco participante en SYGMA | GIMAC | Instrucción BEAC 001/GR/2018 |
| A7 | **Reportes periódicos** a la BEAC y la COBAC | BEAC y COBAC | Instrucción 001/GR/2018, arts. 10–11 |

### 3.3 Vía B: socio autorizado (la elegida)

| # | Requisito | Base |
| --- | --- | --- |
| B1 | **Contrato de distribución o de socio técnico** con un banco o establecimiento de pago autorizado en Guinea Ecuatorial | Reg. 04/18, arts. 60 y 63 |
| B2 | **Comunicación del socio a la COBAC** de la externalización y de la nueva solución técnica. La COBAC tiene 3 meses para pronunciarse | Reg. 04/18, arts. 29, 31 y 60–62 |
| B3 | **Saldos y fondos en los libros del socio**: FondosEG solo recoge órdenes y documentos | Reg. 04/18, art. 63 |
| B4 | **Mostrar el nombre, el logotipo y la dirección del socio** en la app y en los contratos | Reg. 04/18, art. 64 |
| B5 | Los **gestores** como subdistribuidores del socio, si el abogado lo confirma | Reg. 04/18, art. 63 |

### 3.4 Operaciones con el exterior (Revolut)

El régimen de cambios (Reg. 02/18) solo permite pagos con el exterior a través de **intermediarios autorizados**: entidades de crédito y la administración de correos; para el cambio manual, también entidades de microfinanzas y casas de cambio. Además, las transferencias de más de **100 M FCFA** se declaran a la BEAC con 30 días de antelación.

Los envíos a Revolut (`lib/server/revolut.ts`: pagos a Revolut, cuenta bancaria o tarjeta) **solo deberían salir a través de un banco autorizado** y nunca desde FondosEG directamente. Según el Reg. 04/18 (art. 12), un establecimiento de pago opera dentro de la CEMAC y solo puede recibir fondos del exterior.

---

## 4. Revisión de los Términos y condiciones

| Sección | Qué dice hoy | Problema | Qué cambiar |
| --- | --- | --- | --- |
| §1 Objeto | Acuerdo con «el operador de la plataforma» | El operador no está identificado | Razón social, RCCM, NIF, domicilio y representante |
| §2 Naturaleza del servicio | FondosEG «no es por sí mismo» una entidad autorizada; un proveedor «podrá» ejecutar las operaciones | **Riesgo principal.** Las billeteras y transferencias se liquidan en la base de datos de FondosEG, así que en la práctica sí presta el servicio. El art. 80 prohíbe dar a entender que se está habilitado, y una fórmula ambigua no protege | Vía B: «Los servicios de pago los presta [socio], autorizado con el n.º [x]. FondosEG actúa como su distribuidor». Vía A: nombre y número de licencia propios |
| §3 Elegibilidad y cuentas | Datos exactos y uso personal de la cuenta | No dice cómo se verifica la identidad ni qué niveles de cuenta hay | Añadir niveles de verificación (KYC) y límites por nivel (Reg. 04/18, arts. 18 y 40) |
| §4 Verificación y límites | Bien planteado | No cita el deber de confidencialidad ante las autoridades ni la conservación | Añadir conservación de 10 años y que no se informará al cliente de una declaración de sospecha (Reg. 02/24) |
| §5 Órdenes de transferencia | Revisión previa, reserva de 24 h, irreversibilidad y plazos estimados | Falta **el momento exacto en que la orden es irrevocable**, el **plazo máximo de ejecución** y qué pasa con una **operación no autorizada**: aviso y devolución | Fijar el momento de recepción y de irrevocabilidad, el plazo de ejecución, y el plazo y la vía para avisar de operaciones no autorizadas y para devolver el dinero (R-2020/05) |
| §6 Saldos y comisiones | Saldos como «registros operativos» y tarifa mostrada antes de confirmar | Si los saldos son dinero de clientes, debe decirse **dónde están depositados** y que están protegidos. Hay que publicar las tarifas | Indicar la cuenta de fondos de clientes del socio o la propia (arts. 52–54), enlazar la tarifa pública y describir el reembolso del saldo |
| §7 Alquileres y proveedores externos | Revolut «u otro proveedor» | El cobro de alquileres por cuenta de propietarios es un servicio de pago. Los envíos al exterior están sujetos al régimen de cambios | Nombrar al proveedor que cobra y al banco que envía al exterior, y quitar Revolut hasta que lo valide el abogado |
| §8 APIs | Correcto | Los integradores que cobran a sus propios clientes podrían ser a su vez distribuidores | Exigir a cada integrador un contrato y una declaración de su actividad (ver la pregunta 3 de la sección 7) |
| §10 Cambios y suspensión | «Procuraremos comunicar» los cambios materiales | El Reg. 04/18 (art. 41) exige avisar **con 1 mes de antelación** y permitir rescindir sin coste | Aviso de 1 mes, derecho a rescindir gratis y forma del aviso |
| §11 Responsabilidad | El usuario responde por todo lo autorizado desde su cuenta | Las normas de protección del consumidor reparten la responsabilidad en las operaciones no autorizadas; una exclusión amplia puede ser abusiva (Reg. 01/20) | Limitar la responsabilidad del usuario a los casos de negligencia grave o fraude |
| §13 Reclamaciones | Objetivo de 15 días y mediación «cuando proceda» | Hay que citar el **procedimiento de R-2020/06** y el **mediador** concreto | Plazo legal, gratuidad, canales y mediador; el objetivo de 15 días puede mantenerse si no supera el plazo legal |
| §14 Ley aplicable | Normas de Guinea Ecuatorial y de la CEMAC | Los datos de licencia se remiten a «la documentación de alta» | Ponerlos en la propia página |
| No existe | — | Faltan cláusulas obligatorias o habituales | **Cierre de la cuenta y devolución del saldo**, cuentas inactivas, idioma del contrato, duración, y protección de los fondos si el socio pierde la licencia (arts. 75–78) |

---

## 5. Revisión de la Política de privacidad

| Sección | Problema | Qué cambiar |
| --- | --- | --- |
| §1 Responsable | No está identificado; el propio texto lo deja pendiente | Razón social, domicilio y contacto de protección de datos del operador. Con socio, explicar qué datos trata cada uno (Ley 1/2016) |
| §2 Datos | Dice que la autenticación la gestiona **Supabase**, pero **la app usa Clerk** (`@clerk/nextjs` en 16 archivos, sin llamadas a `supabase.auth`) | Sustituir por Clerk como proveedor de identidad y mantener Supabase como base de datos |
| §2 Datos | No cita los datos biométricos ni el documento escaneado que pedirá la verificación de identidad | Añadirlos cuando exista el flujo de verificación, con su plazo de conservación |
| §5 Fundamentos | Usa conceptos del RGPD europeo («interés legítimo», «portabilidad») | Ajustarlos a las bases y derechos de la Ley 1/2016 (acceso, rectificación, cancelación y oposición, según las fuentes) |
| §6 Destinatarios | Falta **Clerk** y el proveedor de alojamiento. Con socio, el **socio** pasa a ser destinatario principal | Añadir Clerk, el proveedor de alojamiento y el socio |
| §7 Transferencias internacionales | Bien planteado, pero aplazado («antes de habilitarlos en producción») | Indicar el país de cada proveedor (Clerk, Supabase, Twilio, Resend, Revolut) y la garantía aplicada |
| §8 Conservación | «Los periodos exigidos por la normativa», sin cifra | **10 años** para identificación y operaciones (Reg. 04/18, art. 50; antiblanqueo) |
| §9 Seguridad | Correcta | Mencionar la notificación de incidentes al socio y a la COBAC (R-2024/01) |
| No existe | Falta el **secreto profesional** y la confidencialidad bancaria | Añadirlos: el operador y el socio están sujetos a ese secreto |

**Política de cookies (mismo archivo):** describe cookies de sesión de **Supabase**, pero la sesión la gestiona **Clerk** con sus propias cookies técnicas. Hay que corregir el inventario, porque el propio texto obliga a hacerlo cuando cambian los proveedores.

---

## 6. Prioridades

1. **Ahora, sin coste:**
   - No operar con dinero real (arts. 79 y 84).
   - Corregir en la Privacidad y en la Política de cookies el cambio de Supabase a Clerk.
   - Revisar que la web no presente las billeteras como un servicio autorizado (art. 80).
2. **Antes de firmar con el socio:** constituir la sociedad en el RCCM y preparar la política antiblanqueo básica.
3. **Al firmar con el socio:**
   - Reescribir el §2 de los Términos con su nombre y licencia.
   - Añadir las cláusulas que faltan (§5, §6, §10, §11, §13 y cierre de cuenta).
   - Identificar al responsable en la Privacidad.
4. **Antes del piloto:** cuenta de fondos de clientes en el socio, consulta a ORTEL, decisión sobre Revolut y revisión completa por el abogado.

---

## 7. Preguntas para el abogado local

1. ¿Qué entidad de Guinea Ecuatorial puede ser socio (BANGE con Muni Dinero, BGFIBank con BGFIMoney…) y bajo qué figura: distribuidor, socio técnico o ambas?
2. ¿Puede FondosEG mantener saldos «de registro» en su base de datos mientras los fondos reales están en el socio, o debe limitarse a mostrar los saldos del socio?
3. ¿Necesitan los integradores de la API (por ejemplo, CasasEG) su propio contrato de distribución?
4. ¿Hace falta autorización de ORTEL por enviar SMS operativos, o solo para servicios USSD o de dinero móvil?
5. ¿Cuál es el plazo legal de respuesta a las reclamaciones según R-2020/06 y quién es el mediador competente en Guinea Ecuatorial?
6. ¿Qué exige la Ley 1/2016 para alojar datos en Estados Unidos o Europa (Clerk, Supabase, Twilio, Resend), dado que el Órgano Rector no está operativo?
7. ¿Están vigentes y bien citados los Reglamentos 02/24 y 04/24 y los COBAC R-2019/01, R-2019/02, R-2020/04-06, R-2023/01 y R-2024/01?
8. ¿Cómo se tramitan en Guinea Ecuatorial la licencia (vía A) y la comunicación de la externalización (vía B) ante el Ministerio de Hacienda y el Consejo Nacional de Crédito?
9. ¿Pueden mantenerse los envíos de Revolut a través de un banco autorizado, o hay que retirarlos?

---

## 8. Fuentes

**Textos oficiales**

- [Reglamento 04/18/CEMAC/UMAC/COBAC sobre servicios de pago (BEAC)](https://www.beac.int/wp-content/uploads/2019/07/REGLEMENT-N-04-18-CEMAC-UMAC-COBAC-du-21-d%C3%A9cembre-2018.pdf)
- [Reglamento 02/18/CEMAC/UMAC/CM sobre el régimen de cambios (BEAC)](https://www.beac.int/wp-content/uploads/2020/06/REGLEMENT-02-18-CEMAC-UMAC-CM_001.pdf)
- [Reglamentos de cambios en la web de la BEAC](https://www.beac.int/p-des-changes/reglements/)
- [COBAC R-2019/02, normas prudenciales de los establecimientos de pago](https://cesttoutdroit.com/wp-content/uploads/2023/06/23-septembre-2019-Reglement-COBAC-R-2019-02-normes-prudentielles-etablissements-de-paiement.pdf)
- [Informe anual de la COBAC 2024](https://www.beac.int/wp-content/uploads/2016/10/Rapport-annuel-de-la-COBAC-2024-PDF-14.8-Mo_compressed-1.pdf)
- [Evaluación mutua del GAFI sobre Guinea Ecuatorial (en español)](https://www.fatf-gafi.org/content/dam/fatf-gafi/fsrb-mer/Equatorial-Guinea-Spanish-MER.pdf.coredownload.inline.pdf)

**Fuentes secundarias**

- [El estatuto de los establecimientos de pago en la CEMAC (Kalieu Elongo)](https://kalieu-elongo.com/le-statut-des-etablissements-de-paiement-en-zone-cemac/)
- [Marco regulador de las fintech en la CEMAC (Droit Médias Finance)](https://droitmediasfinance.com/index.php/actualites/droit-tech-fintech/987-tribune-fintech-le-cadre-reglementaire-des-fintechs-finance-numerique-en-zone-cemac-me-landry-mballa)
- [Nuevo reglamento CEMAC de protección del consumidor bancario (Kalieu Elongo)](https://kalieu-elongo.com/un-nouveau-reglement-cemac-pour-la-protection-des-consommateurs-de-services-et-produits-bancaires/)
- [Reclamación y mediación en los litigios bancarios (L'Essentiel, Lextenso)](https://www.labase-lextenso.fr/l-essentiel-droits-africains-des-affaires/2021-n5/reglement-amiable-des-litiges-bancaires-la-reclamation-et-la-mediation-consacrees-et-organisees-DAA200a8)
- [Obligaciones de protección del consumidor de servicios de pago, R-2020/05 (L'Essentiel, Lextenso)](https://www.labase-lextenso.fr/l-essentiel-droits-africains-des-affaires/2021-n7/plus-d-obligations-a-la-charge-des-etablissements-pour-plus-protection-du-consommateur-de-services-de-paiement-DAA200e5)
- [Nuevos reglamentos antiblanqueo CEMAC de diciembre de 2024 (Droit Médias Finance)](https://droitmediasfinance.com/index.php/actualites/droit-bancaire/948-aml-blanchiment-des-capitaux-cemac-trois-nouveaux-reglements-adoptes-en-decembre-2024-sur-la-prevention-repression-et-sanctions-financieres-ciblees)
- [COBAC R-2023/01, diligencias antiblanqueo (Droit Médias Finance)](https://droitmediasfinance.com/index.php/actualites/droit-bancaire/739-cobac-le-reglement-cobac-r-2023-01-relatif-aux-nouvelles-diligences-des-etablissements-assujettis-en-matiere-de-lutte-contre-le-blanchiment-de-capitaux-entrera-en-vigueur-le-1er-juillet-2024)
- [Ley 1/2016 de Guinea Ecuatorial (DLA Piper)](https://www.dlapiperdataprotection.com/?c=GQ&t=law)
- [Guinea Ecuatorial (dataprotection.africa)](https://dataprotection.africa/equatorial-guinea/)
