/* Ejemplos para el carrusel «¿Te suena alguna de estas?» (hero, panel abierto).
   Son situaciones ILUSTRATIVAS y típicas por rubro: no son mensajes recibidos
   ni testimonios de clientes, y el sitio no debe presentarlos como tales.
   Se muestran en orden aleatorio en cada visita.
   Para agregar uno: { rubro: '…', texto: '…' } en primera persona, sin nombres
   de personas ni empresas. */
window.FAROLABS_EJEMPLOS = [
  // Comercio y retail
  { rubro: 'Comercio', texto: 'Cada fin de mes perdemos dos días cuadrando el inventario entre tres planillas que nunca coinciden.' },
  { rubro: 'Comercio', texto: 'Tenemos dos locales y no sabemos qué se vende más en cada uno; compramos al ojo y siempre sobra o falta algo.' },
  { rubro: 'Comercio', texto: 'Las ventas de la tienda online y las del local se descuentan del stock a mano, y ya vendimos dos veces el mismo producto.' },

  // Distribución y mayoristas
  { rubro: 'Distribuidora', texto: 'Los pedidos nos llegan por WhatsApp, correo y teléfono, y cada semana se nos pierde alguno.' },
  { rubro: 'Distribuidora', texto: 'Los vendedores en terreno anotan los pedidos en papel y en la oficina los volvemos a digitar; los errores los descubre el cliente.' },
  { rubro: 'Distribuidora', texto: 'No sabemos cuánto nos debe cada cliente hasta que alguien revisa el Excel de cobranza, y eso pasa una vez al mes.' },

  // Logística y transporte
  { rubro: 'Transporte', texto: 'Coordinamos los despachos por grupos de WhatsApp y nadie sabe con certeza qué camión salió y cuál sigue en bodega.' },
  { rubro: 'Transporte', texto: 'Las guías de despacho firmadas vuelven en papel, se acumulan en una caja y facturamos con semanas de atraso.' },
  { rubro: 'Transporte', texto: 'Cada conductor rinde sus gastos de ruta con boletas sueltas y cuadrarlas nos toma media jornada por camión.' },

  // Restaurantes y cafeterías
  { rubro: 'Restaurante', texto: 'Compramos insumos sin saber cuánto se usó realmente; a fin de mes los números de cocina nunca calzan con las ventas.' },
  { rubro: 'Restaurante', texto: 'Los turnos del personal se arman en una pizarra y cada semana hay alguien que no se enteró del cambio.' },
  { rubro: 'Restaurante', texto: 'Los pedidos de las aplicaciones de delivery se ingresan a mano en la caja y en las horas peak se nos escapan.' },

  // Salud
  { rubro: 'Clínica', texto: 'Las horas se agendan en un cuaderno y por teléfono; los pacientes que no llegan nos dejan bloques vacíos que nadie rellena.' },
  { rubro: 'Clínica', texto: 'Las fichas están parte en papel y parte en el computador, y para atender a un paciente hay que buscar en los dos lados.' },
  { rubro: 'Centro médico', texto: 'Cuadrar lo que pagan las isapres, Fonasa y los particulares nos toma días, y siempre queda una diferencia sin explicar.' },

  // Construcción
  { rubro: 'Construcción', texto: 'Los materiales se piden desde la obra por teléfono y la oficina se entera del gasto cuando llega la factura.' },
  { rubro: 'Construcción', texto: 'No sabemos cuánto llevamos gastado de cada obra hasta el cierre; los sobrecostos aparecen cuando ya no hay nada que hacer.' },
  { rubro: 'Construcción', texto: 'Los estados de pago se arman en Excel con datos que mandan los jefes de obra a su manera, y cada uno los mide distinto.' },

  // Manufactura
  { rubro: 'Fábrica', texto: 'Planificamos la producción en una planilla que solo entiende una persona; cuando sale de vacaciones, todo se complica.' },
  { rubro: 'Fábrica', texto: 'Nos quedamos sin materia prima a mitad de un pedido porque nadie avisó que el stock estaba bajo.' },
  { rubro: 'Taller industrial', texto: 'Cotizar un trabajo nos toma días porque hay que juntar precios, horas y materiales que están en lugares distintos.' },

  // Servicios profesionales
  { rubro: 'Oficina contable', texto: 'Cada mes perseguimos a los clientes por correo para que nos manden sus documentos, y siempre llegan el último día.' },
  { rubro: 'Estudio jurídico', texto: 'Los plazos de las causas los lleva cada abogado en su agenda; ya se nos pasó uno y no queremos que vuelva a ocurrir.' },
  { rubro: 'Consultora', texto: 'No sabemos cuántas horas le dedicamos a cada cliente, así que no sabemos cuáles proyectos nos dejan plata.' },

  // Recursos humanos y remuneraciones
  { rubro: 'Empresa de servicios', texto: 'Las asistencias se registran en planillas que mandan los supervisores y las liquidaciones salen con errores todos los meses.' },
  { rubro: 'Empresa de servicios', texto: 'Las solicitudes de vacaciones y permisos llegan por correo, WhatsApp o de palabra, y nadie tiene claro cuántos días le quedan a cada uno.' },
  { rubro: 'Contratista', texto: 'Juntar la documentación laboral que nos pide el mandante cada mes nos toma una semana entera de una persona.' },

  // Inmobiliaria y administración
  { rubro: 'Administración de edificios', texto: 'Los gastos comunes se calculan en Excel y los vecinos reclaman porque no entienden cómo se llegó al monto.' },
  { rubro: 'Corredora de propiedades', texto: 'Los interesados escriben por cinco portales distintos y respondemos tarde o dos veces a la misma persona.' },
  { rubro: 'Arriendos', texto: 'Llevamos los contratos, reajustes y pagos de cada propiedad en carpetas; saber quién está atrasado requiere revisarlas una por una.' },

  // Talleres y servicio técnico
  { rubro: 'Taller mecánico', texto: 'Las órdenes de trabajo están en papel y cuando el cliente llama preguntando por su auto hay que ir a buscar al mecánico.' },
  { rubro: 'Servicio técnico', texto: 'Los equipos que nos dejan para reparar se anotan en un cuaderno y a veces no sabemos cuánto tiempo llevan esperando.' },
  { rubro: 'Taller mecánico', texto: 'Compramos repuestos para cada trabajo por separado porque no sabemos qué tenemos en bodega.' },

  // Educación
  { rubro: 'Colegio', texto: 'Las comunicaciones a los apoderados salen por tres canales distintos y siempre hay familias que dicen que no les llegó nada.' },
  { rubro: 'Instituto de capacitación', texto: 'Las inscripciones, pagos y certificados de cada curso los manejamos a mano y se nos cruzan los datos entre cursos.' },
  { rubro: 'Jardín infantil', texto: 'Llevamos la asistencia y los pagos mensuales en un cuaderno y conciliarlos con la cuenta bancaria es una pesadilla.' },

  // Agro y alimentos
  { rubro: 'Agrícola', texto: 'Registramos la cosecha por trabajador en papel para pagar por trato, y cada semana hay reclamos por diferencias.' },
  { rubro: 'Agrícola', texto: 'Las aplicaciones de riego y fertilizante quedan en la memoria del encargado; cuando hay que rendirlas, no hay registro.' },
  { rubro: 'Productor de alimentos', texto: 'Para cumplir con la trazabilidad de cada lote juntamos papeles de tres áreas, y una auditoría nos paraliza dos días.' },

  // Turismo y hotelería
  { rubro: 'Hostal', texto: 'Las reservas llegan por varias plataformas y por teléfono, y ya nos pasó tener dos huéspedes para la misma pieza.' },
  { rubro: 'Agencia de turismo', texto: 'Armar cada cotización de viaje es copiar y pegar desde varios documentos, y los precios desactualizados nos hacen perder plata.' },

  // Compras y licitaciones
  { rubro: 'Proveedor del Estado', texto: 'Revisamos las licitaciones a mano todos los días y aun así nos enteramos tarde de las que nos convenían.' },
  { rubro: 'Empresa mediana', texto: 'Las órdenes de compra se aprueban por correo y nadie sabe en qué paso está cada una ni quién la tiene detenida.' },

  // Ventas y atención
  { rubro: 'Empresa de servicios', texto: 'Los clientes potenciales quedan anotados en el celular de cada vendedor; si uno se va, se lleva la cartera con él.' },
  { rubro: 'Ecommerce', texto: 'Respondemos las mismas preguntas de clientes cien veces al día y el equipo no alcanza a hacer nada más.' },
  { rubro: 'Ecommerce', texto: 'Cuando un cliente pregunta por su pedido tenemos que revisar la tienda, el correo y la empresa de despacho para responderle.' },

  // Organizaciones
  { rubro: 'Fundación', texto: 'Los reportes para los donantes los armamos cada trimestre juntando datos a mano, y siempre terminamos a última hora.' },
  { rubro: 'Junta de vecinos', texto: 'Las cuotas, socios y solicitudes los lleva una sola persona en su computador; si se enferma, nadie sabe nada.' }
];
