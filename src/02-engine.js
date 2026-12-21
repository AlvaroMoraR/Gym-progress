/* ===================== ENGINE (pure logic, no DOM) ===================== */
const GP = (() => {
'use strict';

/* ---------- Exercise library ---------- */
// e: maquina | polea | mancuerna | peso | cardio ; d: 1 básico, 2 intermedio, 3 avanzado
// z: zonas que, si duelen, desaconsejan el ejercicio ; k: reps | time | cardio
const EX = [
 {id:'chest_press',n:'Press de pecho en máquina',g:'Pecho',m:'Pectoral mayor, tríceps, deltoides anterior',e:'maquina',d:1,p:'press',k:'reps',z:['hombro','codo'],
  t:['Ajusta el asiento para que las asas queden a la altura del pecho medio.','Espalda y cabeza apoyadas, omóplatos ligeramente juntos y hacia abajo.','Empuja exhalando hasta casi extender los codos, sin bloquearlos.','Vuelve despacio (2–3 s) hasta notar un estiramiento suave en el pecho.'],
  x:['Asiento demasiado alto o bajo: el esfuerzo se va a los hombros.','Despegar la espalda o arquear en exceso la zona lumbar.','Bloquear los codos de golpe al final.','Bajar rápido y rebotar.'],alt:['db_bench','cable_press','pushup_incline']},
 {id:'lat_pulldown',n:'Jalón al pecho',g:'Espalda',m:'Dorsal ancho, bíceps, romboides, trapecio medio',e:'polea',d:1,p:'pulldown',k:'reps',z:['hombro','codo'],
  t:['Sujeta la barra algo más ancha que los hombros y fija los muslos bajo el rodillo.','Pecho alto e inclínate atrás solo unos 10–15°.','Tira llevando los codos hacia abajo y atrás hasta la parte alta del pecho.','Sube controlando hasta estirar los brazos sin perder la postura.'],
  x:['Tirar con impulso balanceando el tronco.','Bajar la barra por detrás de la nuca.','Encoger los hombros hacia las orejas.','Recorrido corto sin estirar arriba.'],alt:['assisted_pullup','straight_arm_pulldown','machine_row']},
 {id:'leg_press',n:'Prensa de piernas',g:'Piernas',m:'Cuádriceps, glúteos, isquiotibiales',e:'maquina',d:1,p:'legpress',k:'reps',z:['rodilla','lumbar','cadera'],
  t:['Pies en el centro de la plataforma, a la anchura de las caderas.','Zona lumbar y glúteos siempre pegados al respaldo.','Baja hasta que las rodillas formen unos 90° sin que la pelvis se levante.','Empuja con todo el pie sin bloquear las rodillas arriba.'],
  x:['Bajar tanto que la pelvis se despega (dolor lumbar).','Rodillas que se van hacia dentro.','Bloquear las rodillas al extender.','Apoyar solo la punta de los pies.'],alt:['goblet_squat','hack_squat','leg_ext','hip_thrust_machine','glute_bridge']},
 {id:'seated_row',n:'Remo sentado en polea',g:'Espalda',m:'Dorsal, romboides, trapecio medio, bíceps',e:'polea',d:1,p:'row',k:'reps',z:['lumbar','codo'],
  t:['Pies en los apoyos y rodillas ligeramente flexionadas.','Tronco erguido; no te balancees.','Lleva el agarre al abdomen juntando los omóplatos.','Vuelve estirando los brazos sin redondear la espalda.'],
  x:['Echar el tronco atrás para mover más peso.','Redondear la zona lumbar al volver.','Tirar solo con los brazos.','Subir los hombros.'],alt:['machine_row','chest_supported_row','db_row']},
 {id:'shoulder_press',n:'Press de hombros en máquina',g:'Hombros',m:'Deltoides anterior y medio, tríceps',e:'maquina',d:1,p:'ohp',k:'reps',z:['hombro','cuello','codo'],
  t:['Ajusta el asiento para que las asas queden a la altura de los hombros.','Espalda apoyada y abdomen firme.','Empuja hacia arriba sin bloquear los codos.','Baja controlando hasta la altura de la barbilla.'],
  x:['Arquear la espalda para empujar.','Bajar demasiado si notas molestia en el hombro.','Usar demasiado peso y acortar el recorrido.'],alt:['db_shoulder_press','lateral_raise','cable_lateral']},
 {id:'leg_curl',n:'Curl femoral sentado',g:'Piernas',m:'Isquiotibiales, gemelos',e:'maquina',d:1,p:'legcurl',k:'reps',z:['rodilla'],
  t:['Alinea la rodilla con el eje de la máquina.','Fija los muslos con el rodillo superior.','Flexiona las rodillas llevando los talones hacia abajo y atrás.','Vuelve despacio sin dejar caer el peso.'],
  x:['Rodilla desalineada con el eje.','Levantar la cadera del asiento.','Soltar el peso de golpe al volver.'],alt:['lying_leg_curl','glute_bridge','rdl_db']},
 {id:'plank',h:1,n:'Plancha abdominal',g:'Core',m:'Recto y transverso abdominal, oblicuos, glúteos',e:'peso',d:1,p:'plank',k:'time',z:['lumbar','hombro'],
  t:['Antebrazos en el suelo, codos bajo los hombros.','Cuerpo en línea recta de cabeza a talones.','Aprieta glúteos y abdomen como si fueras a recibir un golpe.','Respira de forma continua; no aguantes el aire.'],
  x:['Cadera caída (carga la zona lumbar).','Cadera demasiado alta.','Mirar al frente forzando el cuello.','Contener la respiración.'],alt:['knee_plank','dead_bug','pallof']},

 {id:'db_bench',n:'Press de banca con mancuernas',g:'Pecho',m:'Pectoral, tríceps, deltoides anterior',e:'mancuerna',d:2,p:'press',k:'reps',z:['hombro','codo'],
  t:['Túmbate con los pies firmes en el suelo.','Codos a unos 45° del tronco.','Baja las mancuernas hasta los lados del pecho.','Empuja hacia arriba juntándolas ligeramente.'],x:['Codos muy abiertos a 90°.','Rebotar abajo.','Despegar los glúteos del banco.'],alt:['chest_press','cable_press','pushup_incline']},
 {id:'pushup_incline',h:1,n:'Flexiones inclinadas',g:'Pecho',m:'Pectoral, tríceps, core',e:'peso',d:1,p:'pushup',k:'reps',z:['hombro','codo','muneca'],
  t:['Manos en un banco o barra a la altura de la cadera.','Cuerpo recto, abdomen firme.','Baja el pecho hacia el apoyo con codos a 45°.','Empuja hasta extender los brazos.'],x:['Cadera hundida.','Cabeza adelantada.','Recorrido corto.'],alt:['chest_press','db_bench']},
 {id:'cable_press',n:'Press de pecho en polea',g:'Pecho',m:'Pectoral, tríceps, core',e:'polea',d:2,p:'press',k:'reps',z:['hombro'],
  t:['Poleas a la altura del pecho, un pie adelantado.','Empuja al frente juntando las manos.','Vuelve controlando sin que los codos pasen muy atrás.'],x:['Girar el tronco.','Abrir demasiado los brazos al volver.'],alt:['chest_press','db_bench']},
 {id:'pec_deck',n:'Aperturas en máquina',g:'Pecho',m:'Pectoral mayor, deltoides anterior',e:'maquina',d:1,p:'fly',k:'reps',z:['hombro'],
  t:['Asiento a la altura de los hombros.','Codos ligeramente flexionados y fijos.','Junta los brazos al frente apretando el pecho.','Abre despacio sin pasar de la línea del cuerpo.'],x:['Abrir en exceso estirando el hombro.','Doblar y estirar los codos.'],alt:['cable_press','chest_press']},
 {id:'assisted_pullup',n:'Dominadas asistidas',g:'Espalda',m:'Dorsal, bíceps, core',e:'maquina',d:2,p:'pulldown',k:'reps',z:['hombro','codo'],
  t:['Rodillas en la plataforma; más contrapeso = más ayuda.','Agarre algo más ancho que los hombros.','Sube llevando el pecho a la barra.','Baja controlado hasta estirar los brazos.'],x:['Balancearse.','Medio recorrido.'],alt:['lat_pulldown','straight_arm_pulldown']},
 {id:'straight_arm_pulldown',n:'Pullover en polea',g:'Espalda',m:'Dorsal ancho, redondo mayor',e:'polea',d:2,p:'pullover',k:'reps',z:['hombro'],
  t:['De pie frente a la polea alta, ligera inclinación del tronco.','Brazos casi rectos.','Lleva la barra hasta los muslos en arco.','Sube controlando.'],x:['Doblar los codos convirtiéndolo en un jalón.','Mover la espalda baja.'],alt:['lat_pulldown','machine_row']},
 {id:'machine_row',n:'Remo en máquina con apoyo',g:'Espalda',m:'Dorsal, romboides, bíceps',e:'maquina',d:1,p:'row',k:'reps',z:['codo'],
  t:['Pecho apoyado en el soporte.','Tira de las asas juntando omóplatos.','Vuelve estirando los brazos despacio.'],x:['Despegar el pecho del apoyo.','Encoger los hombros.'],alt:['seated_row','chest_supported_row','db_row']},
 {id:'db_row',n:'Remo con mancuerna a una mano',g:'Espalda',m:'Dorsal, romboides, bíceps',e:'mancuerna',d:2,p:'row',k:'reps',z:['lumbar','codo'],
  t:['Mano y rodilla apoyadas en el banco, espalda plana.','Lleva la mancuerna hacia la cadera.','Baja estirando el brazo sin girar el tronco.'],x:['Girar el tronco para subir.','Espalda redondeada.'],alt:['seated_row','machine_row']},
 {id:'chest_supported_row',n:'Remo con pecho apoyado (banco inclinado)',g:'Espalda',m:'Romboides, dorsal, deltoides posterior',e:'mancuerna',d:1,p:'row',k:'reps',z:['codo'],
  t:['Banco a 30–45°, pecho apoyado.','Rema con ambos brazos llevando codos atrás.','Baja despacio.'],x:['Levantar el pecho del banco.','Usar impulso.'],alt:['machine_row','seated_row']},
 {id:'face_pull',n:'Face pull en polea',g:'Hombros',m:'Deltoides posterior, manguito rotador, trapecio medio',e:'polea',d:1,p:'row',k:'reps',z:[],
  t:['Polea a la altura de la cara con cuerda.','Tira hacia la frente separando las manos.','Codos altos, aprieta los omóplatos.','Vuelve controlando.'],x:['Tirar con la espalda baja.','Usar demasiado peso.'],alt:['machine_row']},

 {id:'goblet_squat',n:'Sentadilla goblet',g:'Piernas',m:'Cuádriceps, glúteos, core',e:'mancuerna',d:2,p:'squat',k:'reps',z:['rodilla','lumbar','cadera'],
  t:['Sujeta la mancuerna contra el pecho.','Pies a la anchura de los hombros, puntas algo abiertas.','Baja sentándote entre las piernas con el pecho alto.','Sube empujando con todo el pie.'],x:['Talones que se levantan.','Rodillas hacia dentro.','Espalda redondeada.'],alt:['leg_press','box_squat']},
 {id:'box_squat',h:1,n:'Sentadilla a banco',g:'Piernas',m:'Cuádriceps, glúteos',e:'peso',d:1,p:'squat',k:'reps',z:['rodilla','cadera'],
  t:['Banco detrás a la altura de las rodillas.','Baja hasta rozar el banco sin dejarte caer.','Sube empujando con los talones.'],x:['Dejarse caer en el banco.','Inclinar en exceso el tronco.'],alt:['goblet_squat','leg_press']},
 {id:'hack_squat',n:'Sentadilla hack en máquina',g:'Piernas',m:'Cuádriceps, glúteos',e:'maquina',d:2,p:'squat',k:'reps',z:['rodilla','lumbar'],
  t:['Espalda y hombros contra el respaldo.','Baja controlando hasta 90° de rodilla.','Empuja sin bloquear.'],x:['Despegar la cadera.','Bajar más de lo que permite tu movilidad.'],alt:['leg_press','goblet_squat']},
 {id:'leg_ext',n:'Extensión de cuádriceps',g:'Piernas',m:'Cuádriceps',e:'maquina',d:1,p:'legext',k:'reps',z:['rodilla'],
  t:['Rodilla alineada con el eje.','Extiende las piernas sin bloquear de golpe.','Baja despacio.'],x:['Patear con impulso.','Levantar la cadera.'],alt:['leg_press','goblet_squat']},
 {id:'lying_leg_curl',n:'Curl femoral tumbado',g:'Piernas',m:'Isquiotibiales',e:'maquina',d:1,p:'lyingcurl',k:'reps',z:['rodilla','lumbar'],
  t:['Túmbate boca abajo con el rodillo sobre los tobillos.','Flexiona llevando talones a glúteos.','Baja controlando.'],x:['Levantar la cadera del banco.','Soltar de golpe.'],alt:['leg_curl','glute_bridge']},
 {id:'glute_bridge',h:1,n:'Puente de glúteos',g:'Glúteos',m:'Glúteo mayor, isquiotibiales, core',e:'peso',d:1,p:'bridge',k:'reps',z:[],
  t:['Boca arriba, rodillas flexionadas, pies apoyados.','Eleva la cadera apretando glúteos.','Mantén 1 s arriba y baja despacio.'],x:['Arquear la zona lumbar en lugar de usar glúteo.','Pies demasiado lejos.'],alt:['hip_thrust_machine','leg_curl']},
 {id:'hip_thrust_machine',n:'Hip thrust en máquina',g:'Glúteos',m:'Glúteo mayor, isquiotibiales',e:'maquina',d:2,p:'bridge',k:'reps',z:['lumbar'],
  t:['Espalda alta en el respaldo, cinturón sobre la cadera.','Empuja la cadera hasta alinear tronco y muslos.','Baja controlando.'],x:['Hiperextender la lumbar arriba.','Mirar al techo forzando el cuello.'],alt:['glute_bridge']},
 {id:'rdl_db',n:'Peso muerto rumano con mancuernas',g:'Piernas',m:'Isquiotibiales, glúteos, erectores',e:'mancuerna',d:2,p:'hinge',k:'reps',z:['lumbar'],
  t:['De pie con mancuernas delante de los muslos.','Lleva la cadera atrás con rodillas algo flexionadas.','Baja por los muslos hasta notar tensión en isquios.','Sube apretando glúteos con la espalda neutra.'],x:['Redondear la espalda.','Doblar mucho las rodillas (se vuelve sentadilla).'],alt:['leg_curl','glute_bridge']},
 {id:'split_squat',n:'Zancada estática',g:'Piernas',m:'Cuádriceps, glúteos',e:'mancuerna',d:2,p:'lunge',k:'reps',z:['rodilla','cadera'],
  t:['Un pie delante y otro detrás, a buena distancia.','Baja la rodilla trasera hacia el suelo.','Sube empujando con el pie delantero.'],x:['Rodilla delantera hacia dentro.','Paso demasiado corto.'],alt:['step_up','leg_press']},
 {id:'step_up',h:1,n:'Subida al cajón',g:'Piernas',m:'Cuádriceps, glúteos',e:'peso',d:1,p:'lunge',k:'reps',z:['rodilla'],
  t:['Cajón bajo (30–40 cm).','Apoya todo el pie y sube empujando con esa pierna.','Baja despacio.'],x:['Impulsarse con la pierna de abajo.','Cajón demasiado alto.'],alt:['split_squat','leg_press']},
 {id:'calf_raise',n:'Elevación de gemelos en máquina',g:'Piernas',m:'Gemelos, sóleo',e:'maquina',d:1,p:'calf',k:'reps',z:[],
  t:['Puntas en el borde, talones libres.','Sube lo máximo posible y mantén 1 s.','Baja hasta estirar.'],x:['Rebotar abajo.','Recorrido corto.'],alt:['step_up']},

 {id:'db_shoulder_press',n:'Press de hombros con mancuernas',g:'Hombros',m:'Deltoides, tríceps',e:'mancuerna',d:2,p:'ohp',k:'reps',z:['hombro','cuello','codo'],
  t:['Sentado con respaldo vertical.','Mancuernas a la altura de las orejas.','Empuja hacia arriba sin chocar.','Baja controlando.'],x:['Arquear la espalda.','Bajar demasiado.'],alt:['shoulder_press','lateral_raise']},
 {id:'lateral_raise',n:'Elevaciones laterales',g:'Hombros',m:'Deltoides medio',e:'mancuerna',d:1,p:'raise',k:'reps',z:['hombro'],
  t:['Mancuernas ligeras a los lados.','Eleva los brazos hasta la altura de los hombros.','Codos algo flexionados, baja despacio.'],x:['Balancear el cuerpo.','Subir por encima de los hombros.'],alt:['cable_lateral','shoulder_press']},
 {id:'cable_lateral',n:'Elevación lateral en polea',g:'Hombros',m:'Deltoides medio',e:'polea',d:1,p:'raise',k:'reps',z:['hombro'],
  t:['Polea baja, de lado a la máquina.','Eleva el brazo hasta la altura del hombro.','Baja controlando.'],x:['Inclinar el tronco.','Usar impulso.'],alt:['lateral_raise']},
 {id:'db_curl',n:'Curl de bíceps con mancuernas',g:'Brazos',m:'Bíceps, braquial',e:'mancuerna',d:1,p:'curl',k:'reps',z:['codo','muneca'],
  t:['De pie, codos pegados al cuerpo.','Sube flexionando el codo.','Baja despacio hasta estirar.'],x:['Balancear el tronco.','Adelantar los codos.'],alt:['cable_curl']},
 {id:'cable_curl',n:'Curl de bíceps en polea',g:'Brazos',m:'Bíceps',e:'polea',d:1,p:'curl',k:'reps',z:['codo','muneca'],
  t:['Polea baja con barra o cuerda.','Codos fijos a los lados.','Sube y baja controlando.'],x:['Mover los codos.','Inclinarse atrás.'],alt:['db_curl']},
 {id:'triceps_pushdown',n:'Extensión de tríceps en polea',g:'Brazos',m:'Tríceps',e:'polea',d:1,p:'pushdown',k:'reps',z:['codo'],
  t:['Polea alta, codos pegados al cuerpo.','Extiende los brazos hacia abajo.','Sube hasta 90° sin mover los codos.'],x:['Separar los codos.','Inclinarse sobre la barra.'],alt:['overhead_triceps']},
 {id:'overhead_triceps',n:'Extensión de tríceps sobre la cabeza',g:'Brazos',m:'Tríceps (porción larga)',e:'mancuerna',d:2,p:'ohext',k:'reps',z:['codo','hombro'],
  t:['Sentado, mancuerna con ambas manos sobre la cabeza.','Baja detrás de la cabeza flexionando los codos.','Extiende sin abrir los codos.'],x:['Codos muy abiertos.','Arquear la espalda.'],alt:['triceps_pushdown']},

 {id:'knee_plank',h:1,n:'Plancha con rodillas apoyadas',g:'Core',m:'Transverso y recto abdominal',e:'peso',d:1,p:'plank',k:'time',z:['hombro'],
  t:['Antebrazos y rodillas en el suelo.','Línea recta de cabeza a rodillas.','Aprieta abdomen y glúteos.'],x:['Cadera alta.','Contener la respiración.'],alt:['plank','dead_bug']},
 {id:'dead_bug',h:1,n:'Dead bug',g:'Core',m:'Transverso abdominal, recto abdominal',e:'peso',d:1,p:'deadbug',k:'reps',z:[],
  t:['Boca arriba, brazos al techo y rodillas a 90°.','Zona lumbar pegada al suelo.','Extiende brazo y pierna contrarios despacio.','Vuelve y cambia de lado.'],x:['Despegar la lumbar.','Ir rápido.'],alt:['plank','pallof']},
 {id:'pallof',n:'Press Pallof en polea',g:'Core',m:'Oblicuos, transverso abdominal',e:'polea',d:1,p:'press',k:'reps',z:[],
  t:['De lado a la polea a la altura del pecho.','Empuja las manos al frente sin dejar que te gire.','Mantén 2 s y vuelve.'],x:['Rotar el tronco.','Peso excesivo.'],alt:['dead_bug','plank']},
 {id:'crunch_machine',n:'Crunch en máquina',g:'Core',m:'Recto abdominal',e:'maquina',d:1,p:'crunch',k:'reps',z:['lumbar','cuello'],
  t:['Ajusta el asiento y sujeta las asas.','Enrolla el tronco llevando el pecho a la pelvis.','Vuelve despacio.'],x:['Tirar con los brazos.','Usar demasiado peso.'],alt:['dead_bug']},
 {id:'bird_dog',h:1,n:'Bird dog',g:'Core',m:'Erectores, glúteo, core',e:'peso',d:1,p:'birddog',k:'reps',z:[],
  t:['En cuadrupedia, espalda neutra.','Extiende brazo y pierna contrarios.','Mantén 2 s sin girar la cadera.'],x:['Arquear la espalda.','Girar la pelvis.'],alt:['dead_bug']},
 {id:'side_plank',h:1,n:'Plancha lateral',g:'Core',m:'Oblicuos, glúteo medio',e:'peso',d:2,p:'plank',k:'time',z:['hombro'],
  t:['De lado, antebrazo bajo el hombro.','Eleva la cadera en línea recta.','Mantén respirando.'],x:['Cadera caída.','Hombro hundido.'],alt:['knee_plank','pallof']},
 {id:'farmer_walk',n:'Paseo del granjero',g:'Core',m:'Agarre, trapecio, core',e:'mancuerna',d:1,p:'walk',k:'time',z:['lumbar'],
  t:['Una mancuerna en cada mano.','Camina erguido con pasos cortos.','Hombros atrás y abdomen firme.'],x:['Inclinarse hacia un lado.','Encoger los hombros.'],alt:['plank']},
 {id:'back_ext',n:'Hiperextensiones a 45°',g:'Espalda',m:'Erectores, glúteos, isquios',e:'peso',d:1,p:'hinge',k:'reps',z:['lumbar'],
  t:['Cadera apoyada en el cojín.','Baja doblando la cadera con la espalda neutra.','Sube hasta alinear el cuerpo, sin pasarte.'],x:['Hiperextender al subir.','Ir rápido.'],alt:['glute_bridge','bird_dog']},

 {id:'pushup',n:'Flexiones',g:'Pecho',m:'Pectoral, tríceps, hombro anterior, core',e:'peso',d:2,p:'pushup',k:'reps',z:['hombro','codo','muneca'],h:1,
  t:['Manos algo más abiertas que los hombros.','Cuerpo recto de cabeza a talones, abdomen firme.','Baja el pecho hasta casi tocar el suelo con codos a 45°.','Empuja hasta estirar los brazos.'],x:['Cadera hundida o muy alta.','Codos abiertos a 90°.','Medio recorrido.'],alt:['pushup_knee','pushup_incline']},
 {id:'pushup_knee',n:'Flexiones con rodillas apoyadas',g:'Pecho',m:'Pectoral, tríceps, core',e:'peso',d:1,p:'pushup',k:'reps',z:['hombro','codo','muneca'],h:1,
  t:['Rodillas en el suelo (sobre una toalla).','Línea recta de cabeza a rodillas.','Baja el pecho controlando y empuja.'],x:['Doblar la cadera.','Bajar la cabeza antes que el pecho.'],alt:['pushup_incline','pushup']},
 {id:'pike_pushup',n:'Flexiones en pica',g:'Hombros',m:'Deltoides, tríceps',e:'peso',d:2,p:'pushup',k:'reps',z:['hombro','cuello','muneca'],h:1,
  t:['Cadera alta formando una V invertida.','Baja la cabeza hacia el suelo entre las manos.','Empuja hasta estirar los brazos.'],x:['Cargar el peso en el cuello.','Codos muy abiertos.'],alt:['pushup_knee']},
 {id:'chair_dips',n:'Fondos en silla',g:'Brazos',m:'Tríceps, pectoral, hombro',e:'peso',d:2,p:'pushdown',k:'reps',z:['hombro','codo','muneca'],h:1,
  t:['Silla estable contra la pared.','Manos en el borde, piernas dobladas.','Baja hasta que los codos formen unos 90°, no más.','Sube empujando con los brazos.'],x:['Bajar demasiado (estresa el hombro).','Silla que se mueve.'],alt:['pushup_knee']},
 {id:'door_row',n:'Remo con toalla en puerta',g:'Espalda',m:'Dorsal, romboides, bíceps',e:'peso',d:1,p:'row',k:'reps',z:['codo'],h:1,
  t:['Pasa una toalla por el pomo de una puerta cerrada y firme; agarra un extremo en cada mano.','Pies cerca de la puerta, cuerpo inclinado hacia atrás con brazos estirados.','Tira juntando los omóplatos hasta acercar el pecho.','Vuelve despacio. Más inclinación = más difícil.'],x:['Puerta abierta o que cede.','Tirar solo con los brazos.','Encoger los hombros.'],alt:['superman']},
 {id:'superman',n:'Superman',g:'Espalda',m:'Erectores, glúteos, espalda alta',e:'peso',d:1,p:'birddog',k:'reps',z:['lumbar'],h:1,
  t:['Boca abajo, brazos estirados al frente.','Eleva brazos y piernas unos centímetros a la vez.','Mantén 2 s y baja despacio.'],x:['Subir demasiado arqueando la lumbar.','Tensar el cuello.'],alt:['bird_dog']},
 {id:'air_squat',n:'Sentadilla libre',g:'Piernas',m:'Cuádriceps, glúteos, core',e:'peso',d:1,p:'squat',k:'reps',z:['rodilla','cadera'],h:1,
  t:['Pies a la anchura de los hombros, puntas algo abiertas.','Baja llevando la cadera atrás con el pecho alto.','Rodillas en la dirección de los pies.','Sube empujando con todo el pie.'],x:['Talones que se levantan.','Rodillas hacia dentro.'],alt:['box_squat','wall_sit']},
 {id:'reverse_lunge',n:'Zancada atrás alterna',g:'Piernas',m:'Cuádriceps, glúteos',e:'peso',d:2,p:'lunge',k:'reps',z:['rodilla','cadera'],h:1,
  t:['Da un paso atrás y baja la rodilla trasera hacia el suelo.','El peso en la pierna de delante.','Vuelve y alterna.'],x:['Rodilla delantera hacia dentro.','Inclinar mucho el tronco.'],alt:['split_squat','air_squat']},
 {id:'wall_sit',n:'Sentadilla isométrica en pared',g:'Piernas',m:'Cuádriceps, glúteos',e:'peso',d:1,p:'squat',k:'time',z:['rodilla'],h:1,
  t:['Espalda apoyada en la pared.','Baja hasta que las rodillas formen unos 90° o menos si molesta.','Mantén respirando.'],x:['Rodillas por delante de los pies.','Contener la respiración.'],alt:['box_squat']},
 {id:'calf_bw',n:'Elevación de talones',g:'Piernas',m:'Gemelos, sóleo',e:'peso',d:1,p:'calf',k:'reps',z:[],h:1,
  t:['De pie, apóyate ligeramente en una pared.','Sube de puntillas lo máximo posible y mantén 1 s.','Baja despacio.'],x:['Rebotar.','Recorrido corto.'],alt:['calf_raise']},
 {id:'good_morning',n:'Buenos días sin peso',g:'Piernas',m:'Isquiotibiales, glúteos, erectores',e:'peso',d:1,p:'hinge',k:'reps',z:['lumbar'],h:1,
  t:['Manos en la nuca o cruzadas al pecho.','Lleva la cadera atrás con la espalda recta y rodillas suaves.','Sube apretando glúteos.'],x:['Redondear la espalda.','Doblar mucho las rodillas.'],alt:['glute_bridge']},
 {id:'mountain',n:'Escaladores lentos',g:'Core',m:'Core, hombros, cardio',e:'peso',d:2,p:'pushup',k:'time',z:['muneca','hombro'],h:1,
  t:['Posición de flexión con brazos estirados.','Lleva una rodilla al pecho y alterna a ritmo controlado.','Cadera estable.'],x:['Cadera alta.','Ir tan rápido que se pierde la postura.'],alt:['plank']},
 /* ---------- Cueva: mancuernas ajustables + barra (agarre supino) ---------- */
 {id:'chinup',n:'Dominadas supinas',g:'Espalda',m:'Dorsal ancho, bíceps, braquial, core',e:'barra',d:2,p:'hang',k:'reps',rr:[[4,6],[5,8],[5,8],[6,10]],z:['hombro','codo'],h:1,
  t:['Agarre a la anchura de los hombros con las palmas hacia ti.','Cuélgate con los brazos estirados y los hombros activos (lejos de las orejas).','Sube llevando el pecho a la barra hasta pasar la barbilla.','Baja en 2–3 s hasta estirar los brazos del todo.'],
  x:['Balancearse o patalear para subir.','Medio recorrido: no estirar abajo.','Encoger los hombros al colgar.','Dejarse caer de golpe.'],alt:['chinup_neg','db_bent_row']},
 {id:'chinup_neg',n:'Dominadas negativas',g:'Espalda',m:'Dorsal ancho, bíceps, core',e:'barra',d:1,p:'hang',k:'reps',rr:[[3,5],[3,5],[4,6],[4,6]],z:['hombro','codo'],h:1,
  t:['Sube arriba con ayuda de una silla o un pequeño salto, barbilla sobre la barra.','Baja lo más lento que puedas (3–5 s) hasta estirar los brazos.','Vuelve a subir con ayuda y repite.'],
  x:['Bajar en menos de 2 s.','Soltar la tensión a mitad de recorrido.'],alt:['chinup','db_bent_row']},
 {id:'hang_knee_raise',n:'Elevación de rodillas colgado',g:'Core',m:'Recto abdominal, flexores de cadera, agarre',e:'barra',d:2,p:'kneeraise',k:'reps',rr:[[8,10],[8,12],[10,12],[10,15]],z:['hombro','lumbar'],h:1,
  t:['Cuélgate de la barra con los hombros activos.','Sube las rodillas hacia el pecho enrollando la pelvis.','Baja despacio sin balancearte.'],
  x:['Usar el balanceo para subir.','Subir solo hasta la cadera sin enrollar la pelvis.'],alt:['dead_bug','plank']},
 {id:'db_floor_press',n:'Press de suelo con mancuernas',g:'Pecho',m:'Pectoral, tríceps, deltoides anterior',e:'mancuerna',d:1,p:'floorpress',k:'reps',z:['hombro','codo'],h:1,
  t:['Túmbate boca arriba con las rodillas flexionadas y una mancuerna en cada mano.','Codos a unos 45° del tronco.','Baja hasta apoyar suavemente los tríceps en el suelo; pausa de 1 s.','Empuja hasta estirar los brazos sin chocar las mancuernas.'],
  x:['Codos abiertos a 90°.','Rebotar los codos contra el suelo.','Arquear la zona lumbar.'],alt:['pushup','pushup_knee']},
 {id:'db_bent_row',n:'Remo inclinado con mancuernas',g:'Espalda',m:'Dorsal, romboides, deltoides posterior, bíceps',e:'mancuerna',d:2,p:'bentrow',k:'reps',z:['lumbar','codo'],h:1,
  t:['De pie, inclina el tronco unos 45° llevando la cadera atrás, rodillas suaves.','Espalda neutra y abdomen firme.','Lleva las mancuernas hacia la cadera juntando los omóplatos.','Baja controlando sin que se mueva el tronco.'],
  x:['Redondear la espalda.','Erguirse en cada repetición.','Tirar con impulso.'],alt:['chinup','door_row']},
 {id:'db_bridge',n:'Puente de glúteos con mancuerna',g:'Glúteos',m:'Glúteo mayor, isquiotibiales',e:'mancuerna',d:1,p:'bridge',k:'reps',z:[],h:1,
  t:['Boca arriba, mancuerna sobre la cadera sujeta con ambas manos.','Pies apoyados cerca de los glúteos.','Eleva la cadera apretando glúteos y mantén 1–2 s.','Baja despacio.'],
  x:['Arquear la zona lumbar en lugar de usar glúteo.','Empujar con las puntas de los pies.'],alt:['glute_bridge']},
 {id:'db_reverse_lunge',n:'Zancada atrás con mancuernas',g:'Piernas',m:'Cuádriceps, glúteos, core',e:'mancuerna',d:2,p:'lunge',k:'reps',z:['rodilla','cadera'],h:1,
  t:['Una mancuerna en cada mano, brazos estirados.','Da un paso atrás y baja la rodilla trasera cerca del suelo.','Empuja con el pie de delante para volver.','Alterna piernas; cuenta las repeticiones por pierna.'],
  x:['Rodilla delantera hacia dentro.','Paso corto que carga la rodilla.'],alt:['split_squat','reverse_lunge']},
 {id:'db_thruster',n:'Thruster con mancuernas',g:'Piernas',m:'Cuádriceps, glúteos, hombros, tríceps',e:'mancuerna',d:2,p:'thruster',k:'reps',z:['rodilla','hombro','lumbar'],h:1,
  t:['Mancuernas a la altura de los hombros, codos delante.','Baja en sentadilla con el pecho alto.','Al subir, aprovecha el impulso para empujar las mancuernas sobre la cabeza.','Vuelve a los hombros y encadena.'],
  x:['Empujar antes de acabar de subir.','Arquear la espalda arriba.','Peso demasiado alto.'],alt:['goblet_squat','db_shoulder_press']},
 {id:'db_swing',n:'Swing con mancuerna',g:'Glúteos',m:'Glúteos, isquiotibiales, core',e:'mancuerna',d:2,p:'swing',k:'reps',z:['lumbar'],h:1,
  t:['Sujeta una mancuerna por un extremo con las dos manos.','Bisagra de cadera: lleva la mancuerna entre las piernas.','Extiende la cadera con fuerza; la mancuerna sube hasta el pecho.','Los brazos solo guían: la fuerza sale de la cadera.'],
  x:['Convertirlo en sentadilla.','Subir con los brazos.','Redondear la espalda abajo.'],alt:['rdl_db','db_bridge']},
 {id:'finisher',n:'Finisher con mancuernas',g:'Cardio',m:'Sistema cardiovascular, cuerpo completo',e:'cardio',d:2,p:'swing',k:'cardio',z:[],h:1,
  t:['Circuito corto al final de la sesión.','Ritmo alto pero con técnica limpia.','Si pierdes la técnica, baja el peso o descansa unos segundos.'],
  x:['Sacrificar la técnica por velocidad.','Usar el mismo peso que en la fuerza.'],alt:['high_knees']},
 {id:'high_knees',n:'Marcha con rodillas altas',g:'Cardio',m:'Sistema cardiovascular, piernas',e:'cardio',d:1,p:'walk',k:'cardio',z:[],h:1,
  t:['Marcha en el sitio subiendo las rodillas a la altura de la cadera.','Brazos acompañando.','Sin saltos: bajo impacto.'],x:['Saltar (más impacto en rodillas).','Encorvarse.'],alt:['walk_out']},
 {id:'walk_out',n:'Caminar a paso rápido',g:'Cardio',m:'Sistema cardiovascular',e:'cardio',d:1,p:'walk',k:'cardio',z:[],h:1,
  t:['Sal a caminar a un ritmo que te permita hablar con frases cortas.','Usa cuestas si las tienes cerca.'],x:['Ir tan rápido que no puedes hablar.'],alt:['high_knees']},
 {id:'treadmill',n:'Cinta de caminar',g:'Cardio',m:'Sistema cardiovascular, piernas',e:'cardio',d:1,p:'walk',k:'cardio',z:[],
  t:['Empieza caminando a ritmo cómodo.','Usa la inclinación (2–8%) antes que correr.','Brazos sueltos, sin agarrarte a la barandilla.'],x:['Agarrarse a la barra con inclinación alta.','Subir la velocidad demasiado pronto.'],alt:['elliptical','bike']},
 {id:'bike',n:'Bicicleta estática',g:'Cardio',m:'Sistema cardiovascular, cuádriceps',e:'cardio',d:1,p:'bike',k:'cardio',z:[],
  t:['Sillín a la altura de la cadera: rodilla casi extendida abajo.','Cadencia 70–90 rpm.','Ajusta la resistencia para hablar con frases cortas.'],x:['Sillín bajo (sobrecarga la rodilla).','Resistencia muy alta con cadencia baja.'],alt:['elliptical','treadmill']},
 {id:'elliptical',n:'Elíptica',g:'Cardio',m:'Sistema cardiovascular, cuerpo completo',e:'cardio',d:1,p:'walk',k:'cardio',z:[],
  t:['Pies completos en los pedales.','Empuja y tira de los brazos.','Tronco erguido.'],x:['Apoyarse en exceso en los brazos.','Ir de puntillas.'],alt:['bike','treadmill']},
 {id:'rower',n:'Remo ergómetro',g:'Cardio',m:'Sistema cardiovascular, espalda, piernas',e:'cardio',d:2,p:'rowerg',k:'cardio',z:['lumbar'],
  t:['Orden: piernas, tronco, brazos; al volver al revés.','Espalda neutra.','Ritmo 20–24 paladas/min.'],x:['Tirar con los brazos primero.','Redondear la espalda.'],alt:['bike','elliptical']}
];
const EXM = Object.fromEntries(EX.map(e => [e.id, e]));
const CARDIO = ['treadmill','bike','elliptical','rower'];
const CARDIO_HOME = ['finisher','high_knees','walk_out'];
const EQ_LABEL = {maquina:'Máquina',polea:'Polea',mancuerna:'Mancuerna',barra:'Barra de dominadas',peso:'Peso corporal',cardio:'Cardio'};
const DIFF = {1:'Básico',2:'Intermedio',3:'Avanzado'};
const ZONES = {hombro:'Hombro',codo:'Codo',muneca:'Muñeca',lumbar:'Zona lumbar',cadera:'Cadera',rodilla:'Rodilla',cuello:'Cuello'};

/* ---------- Animated demos (stick figure, profile view) ---------- */
const BASE = {h:[100,20],s:[100,36],e:[102,58],w:[104,80],hp:[100,82],k:[102,112],f:[100,142]};
const SEAT = {h:[86,44],s:[84,60],hp:[80,102],k:[116,102],f:[118,138]};
const POSES = {
 press:   [{...SEAT,e:[74,76],w:[100,64]},{...SEAT,e:[110,62],w:[136,62]}],
 fly:     [{...SEAT,e:[70,62],w:[66,48]},{...SEAT,e:[106,58],w:[126,52]}],
 pulldown:[{...SEAT,e:[94,36],w:[100,14]},{...SEAT,e:[74,78],w:[94,58]}],
 pullover:[{...BASE,h:[108,22],s:[104,38],e:[132,24],w:[154,14]},{...BASE,h:[108,22],s:[104,38],e:[112,62],w:[114,84]}],
 row:     [{...SEAT,f:[148,112],k:[120,90],e:[112,66],w:[140,68]},{...SEAT,f:[148,112],k:[120,90],e:[64,72],w:[92,70]}],
 legpress:[{h:[30,62],s:[42,76],e:[52,96],w:[66,104],hp:[72,106],k:[94,70],f:[122,80]},{h:[30,62],s:[42,76],e:[52,96],w:[66,104],hp:[72,106],k:[120,86],f:[156,72]}],
 ohp:     [{...SEAT,e:[104,62],w:[100,42]},{...SEAT,e:[94,32],w:[92,10]}],
 legcurl: [{...SEAT,e:[96,78],w:[110,86],f:[152,104]},{...SEAT,e:[96,78],w:[110,86],f:[106,136]}],
 legext:  [{...SEAT,e:[96,78],w:[110,86],f:[118,138]},{...SEAT,e:[96,78],w:[110,86],f:[152,100]}],
 lyingcurl:[{h:[150,96],s:[136,100],e:[140,118],w:[156,118],hp:[92,104],k:[58,106],f:[24,108]},{h:[150,96],s:[136,100],e:[140,118],w:[156,118],hp:[92,104],k:[58,106],f:[70,72]}],
 plank:   [{h:[154,76],s:[138,82],e:[138,106],w:[160,106],hp:[92,86],k:[60,94],f:[28,104]},{h:[154,77],s:[138,83],e:[138,106],w:[160,106],hp:[92,89],k:[60,96],f:[28,104]}],
 pushup:  [{h:[150,58],s:[136,64],e:[138,86],w:[140,108],hp:[90,82],k:[58,96],f:[28,108]},{h:[150,74],s:[136,82],e:[118,92],w:[140,108],hp:[88,92],k:[58,101],f:[28,108]}],
 squat:   [{...BASE,e:[110,52],w:[124,48]},{h:[118,48],s:[112,62],e:[124,72],w:[138,66],hp:[80,102],k:[112,108],f:[100,142]}],
 hinge:   [{...BASE},{h:[146,60],s:[132,64],e:[130,86],w:[130,106],hp:[94,82],k:[100,112],f:[100,142]}],
 lunge:   [{...BASE},{h:[100,40],s:[100,56],e:[102,78],w:[104,100],hp:[98,100],k:[126,108],f:[128,142]}],
 calf:    [{...BASE},{h:[100,12],s:[100,28],e:[102,50],w:[104,72],hp:[100,74],k:[102,104],f:[100,136]}],
 curl:    [{...BASE},{...BASE,w:[112,42]}],
 pushdown:[{...BASE,e:[100,60],w:[114,46]},{...BASE,e:[100,60],w:[104,88]}],
 ohext:   [{...SEAT,e:[96,24],w:[78,40]},{...SEAT,e:[96,24],w:[100,2]}],
 raise:   [{...BASE},{...BASE,e:[120,40],w:[140,34]}],
 bridge:  [{h:[32,128],s:[48,126],e:[66,132],w:[84,134],hp:[94,126],k:[124,100],f:[136,134]},{h:[32,128],s:[48,124],e:[66,132],w:[84,134],hp:[94,104],k:[126,92],f:[136,134]}],
 crunch:  [{h:[44,118],s:[60,120],e:[56,104],w:[46,96],hp:[102,124],k:[126,100],f:[148,124]},{h:[60,96],s:[72,106],e:[66,92],w:[58,84],hp:[102,124],k:[126,100],f:[148,124]}],
 deadbug: [{h:[40,124],s:[56,124],e:[58,104],w:[60,84],hp:[100,124],k:[100,96],f:[126,96]},{h:[40,124],s:[56,124],e:[40,110],w:[24,100],hp:[100,124],k:[130,118],f:[160,120]}],
 birddog: [{h:[146,66],s:[132,74],e:[132,94],w:[132,114],hp:[84,76],k:[84,114],f:[56,118]},{h:[146,66],s:[132,74],e:[154,66],w:[176,60],hp:[84,76],k:[60,76],f:[32,74]}],
 walk:    [{...BASE,e:[110,58],w:[116,78],k:[112,112],f:[106,142]},{...BASE,e:[92,58],w:[86,78],k:[90,112],f:[84,142]}],
 bike:    [{...SEAT,h:[98,40],s:[92,56],e:[110,70],w:[126,78],k:[118,92],f:[118,128]},{...SEAT,h:[98,40],s:[92,56],e:[110,70],w:[126,78],k:[110,108],f:[136,124]}],
 hang:    [{h:[110,40],s:[98,50],e:[96,30],w:[100,10],hp:[94,92],k:[100,118],f:[82,130]},{h:[110,12],s:[100,30],e:[116,26],w:[100,10],hp:[96,72],k:[102,98],f:[84,110]}],
 kneeraise:[{h:[110,40],s:[100,50],e:[100,30],w:[100,10],hp:[100,92],k:[100,118],f:[96,140]},{h:[110,40],s:[100,50],e:[100,30],w:[100,10],hp:[102,90],k:[128,78],f:[124,104]}],
 floorpress:[{h:[32,126],s:[48,126],e:[58,134],w:[54,110],hp:[94,126],k:[122,104],f:[140,132]},{h:[32,126],s:[48,126],e:[50,106],w:[48,86],hp:[94,126],k:[122,104],f:[140,132]}],
 bentrow: [{h:[146,60],s:[132,64],e:[132,86],w:[132,108],hp:[94,82],k:[100,112],f:[100,142]},{h:[146,60],s:[132,64],e:[114,74],w:[124,92],hp:[94,82],k:[100,112],f:[100,142]}],
 thruster:[{h:[118,48],s:[112,62],e:[124,74],w:[118,58],hp:[80,102],k:[112,108],f:[100,142]},{h:[100,20],s:[100,36],e:[110,20],w:[106,2],hp:[100,82],k:[102,112],f:[100,142]}],
 swing:   [{h:[146,60],s:[132,64],e:[124,84],w:[112,104],hp:[94,82],k:[104,112],f:[100,142]},{...BASE,e:[118,46],w:[138,40]}],
 rowerg:  [{h:[92,56],s:[90,72],e:[106,84],w:[122,84],hp:[82,112],k:[106,88],f:[132,110]},{h:[60,62],s:[66,76],e:[66,96],w:[90,96],hp:[82,112],k:[126,106],f:[154,112]}]
};
const PROPS = {
 press:'<rect x="62" y="40" width="10" height="64" rx="3"/><rect x="60" y="102" width="44" height="8" rx="3"/>',
 fly:'<rect x="62" y="40" width="10" height="64" rx="3"/><rect x="60" y="102" width="44" height="8" rx="3"/>',
 pulldown:'<rect x="60" y="102" width="44" height="8" rx="3"/><line x1="96" y1="0" x2="96" y2="10" stroke-width="2"/>',
 row:'<rect x="60" y="102" width="44" height="8" rx="3"/><rect x="150" y="100" width="8" height="30" rx="3"/>',
 legpress:'<rect x="14" y="70" width="10" height="50" rx="3" transform="rotate(-30 19 95)"/>',
 ohp:'<rect x="62" y="40" width="10" height="64" rx="3"/><rect x="60" y="102" width="44" height="8" rx="3"/>',
 legcurl:'<rect x="62" y="40" width="10" height="64" rx="3"/><rect x="60" y="102" width="44" height="8" rx="3"/>',
 legext:'<rect x="62" y="40" width="10" height="64" rx="3"/><rect x="60" y="102" width="44" height="8" rx="3"/>',
 lyingcurl:'<rect x="20" y="112" width="150" height="7" rx="3"/>',
 ohext:'<rect x="60" y="102" width="44" height="8" rx="3"/>',
 bike:'<circle cx="122" cy="116" r="16" fill="none" stroke-width="2"/><rect x="70" y="102" width="26" height="6" rx="3"/>',
 rowerg:'<rect x="40" y="118" width="130" height="6" rx="3"/>',
 hang:'<line x1="64" y1="8" x2="136" y2="8" stroke-width="4"/>',
 kneeraise:'<line x1="64" y1="8" x2="136" y2="8" stroke-width="4"/>',
 bridge:'',crunch:'',deadbug:''
};
function demoSVG(p, size) {
  const pose = POSES[p] || POSES.squat, A = pose[0], B = pose[1];
  const seg = [['s','e'],['e','w'],['s','hp'],['hp','k'],['k','f']];
  const anim = (attr, a, b) => a === b ? '' : `<animate attributeName="${attr}" values="${a};${b};${a}" dur="2.6s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1"/>`;
  const lines = seg.map(([u, v]) => `<line x1="${A[u][0]}" y1="${A[u][1]}" x2="${A[v][0]}" y2="${A[v][1]}">${anim('x1',A[u][0],B[u][0])}${anim('y1',A[u][1],B[u][1])}${anim('x2',A[v][0],B[v][0])}${anim('y2',A[v][1],B[v][1])}</line>`).join('');
  const head = `<circle r="9" cx="${A.h[0]}" cy="${A.h[1]}" style="fill:var(--lime,#c8f73a)" stroke="none">${anim('cx',A.h[0],B.h[0])}${anim('cy',A.h[1],B.h[1])}</circle>`;
  const ground = ['plank','pushup','bridge','crunch','deadbug','birddog','lyingcurl','floorpress'].includes(p) ? 'y1="136" y2="136"' : 'y1="146" y2="146"';
  return `<svg viewBox="0 0 190 150" ${size ? `width="${size}" height="${Math.round(size*150/190)}"` : ''} role="img" aria-label="Demostración animada"><line x1="6" x2="184" ${ground} style="stroke:var(--line,#2c2c31)" stroke-width="2"/><g style="fill:var(--s3,#3a3a40);stroke:var(--s3,#3a3a40)">${PROPS[p] || ''}</g><g style="stroke:var(--ink,#f3f3f1)" stroke-width="7" stroke-linecap="round" fill="none">${lines}</g>${head}</svg>`;
}

/* ---------- Dates ---------- */
const DAY = 864e5;
const pad = n => String(n).padStart(2, '0');
const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
const weekStart = t => { const d = new Date(t); d.setHours(0,0,0,0); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return d.getTime(); };
const monthKey = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth()+1)}`; };

/* ---------- Phases (8-week initial block) ---------- */
const PHASES = [
 {n:1,name:'Adaptación',weeks:'1–2',sets:2,lo:12,hi:15,rir:'4',rest:75,plank:20,cardioRpe:'4–5',cardioMode:'continuo',desc:'Aprender la técnica y acostumbrar al cuerpo. Pesos cómodos.'},
 {n:2,name:'Consolidación',weeks:'3–4',sets:2,lo:10,hi:12,rir:'3',rest:75,plank:30,cardioRpe:'5',cardioMode:'continuo',desc:'Afianzar la técnica y la regularidad. Primeros ajustes de carga.'},
 {n:3,name:'Mejora de la capacidad física',weeks:'5–6',sets:3,lo:10,hi:12,rir:'2–3',rest:60,plank:35,cardioRpe:'5–6',cardioMode:'intervalos suaves',desc:'Más volumen y algo más de densidad. Cardio con cambios de ritmo.'},
 {n:4,name:'Progresión',weeks:'7–8',sets:3,lo:8,hi:12,rir:'2',rest:75,plank:40,cardioRpe:'6',cardioMode:'intervalos',desc:'Subir cargas cuando el rendimiento lo justifique, siempre lejos del fallo.'}
];
// Program week = active training weeks; a gap >21 days rolls back 2 weeks (re-entry).
function programWeek(sessions, now) {
  const weeks = [...new Set(sessions.map(s => weekStart(s.date)))].sort((a,b) => a-b);
  let n = 0, prev = null;
  for (const w of weeks) {
    if (prev !== null && w - prev > 21*DAY) n = Math.max(0, n - 2);
    n++; prev = w;
  }
  const cur = weekStart(now);
  if (weeks.length && weeks[weeks.length-1] === cur) return Math.max(1, n);
  if (prev !== null && cur - prev > 21*DAY) n = Math.max(0, n - 2);
  return n + 1;
}
const pweek = (prof, sessions, now) => programWeek(prof && prof.programReset ? sessions.filter(s => s.date >= prof.programReset) : sessions, now) + ((prof && prof.phaseOffset) || 0);
const phaseFor = week => PHASES[Math.min(3, Math.floor((Math.max(1, week) - 1) / 2))];

/* ---------- Fatigue / readiness ---------- */
function fatigue(sessions, now, target = 3) {
  const tw = Math.max(3, target || 3); // weekly sessions planned: 5×30′ is normal load, not overload
  const recent = sessions.filter(s => now - s.date < 7*DAY && s.date <= now);
  const last = sessions.length ? sessions.reduce((a,b) => a.date > b.date ? a : b) : null;
  const hoursSince = last ? (now - (last.end || last.date)) / 36e5 : Infinity;
  const rpes = recent.map(s => s.rpe).filter(Boolean);
  const avgRpe = rpes.length ? rpes.reduce((a,b)=>a+b,0) / rpes.length : 0;
  let score = 0;
  if (recent.length >= tw + 1) score += 2; else if (recent.length === tw) score += 1;
  if (avgRpe >= 8.5) score += 2; else if (avgRpe >= 7.5) score += 1;
  if (hoursSince < (tw >= 5 ? 12 : 20)) score += 2; else if (hoursSince < 40 && last && last.rpe >= 8) score += 1;
  const level = score >= 3 ? 'alta' : score >= 1 ? 'media' : 'baja';
  return {level, score, recent: recent.length, avgRpe: +avgRpe.toFixed(1), hoursSince, last};
}
const SORE = {ninguna:0, leves:1, moderadas:2, fuertes:3};
function readiness(check, fat) {
  const base = (check.energy || 3) + (check.sleep || 3);          // 2..10
  let s = base - SORE[check.soreness || 'ninguna'];
  if (fat && fat.level === 'alta') s -= 2; else if (fat && fat.level === 'media') s -= 1;
  if (check.pain && check.painLevel >= 4) s -= 1;
  const level = s <= 4 ? 'baja' : s >= 8 ? 'alta' : 'normal';
  return {score: s, level};
}

/* ---------- Session time split ---------- */
function split(min) {
  const r = min / 60;
  let warm = Math.max(3, Math.round(8*r)), cardio = Math.max(4, Math.round(15*r)), cool = Math.max(2, Math.round(5*r));
  const strength = min - warm - cardio - cool;
  return {warm, strength, cardio, cool};
}

/* ---------- Load logic ---------- */
const round = (v, step) => Math.round(v / step) * step;
const stepFor = ex => ex.e === 'mancuerna' ? 1 : ex.id === 'leg_press' || ex.id === 'hack_squat' ? 5 : 2.5;
function exLogs(sessions, id) {
  const out = [];
  for (const s of [...sessions].sort((a,b) => b.date - a.date))
    for (const e of s.exercises || []) if (e.id === id && (e.pain || (!e.skipped && e.sets.some(x => x.done)))) out.push({...e, date: s.date});
  return out;
}
function lastWeight(sessions, id) {
  const l = exLogs(sessions, id)[0]; if (!l) return null;
  const d = l.sets.filter(x => x.done && x.w != null);
  return d.length ? d[d.length-1].w : null;
}
// returns {w, reps, sec, action, reason}
function recommend(id, sessions, phase, ctx) {
  const ex = EXM[id], logs = exLogs(sessions, id), now = ctx.now;
  const st = stepFor(ex);
  if (ex.k === 'time') {
    const last = logs[0];
    let sec = phase.plank;
    if (last) {
      const best = Math.max(...last.sets.filter(x=>x.done).map(x => x.r || 0));
      sec = Math.max(15, Math.min(best >= last.target.lo && last.rpe <= 7 ? best + 5 : best, phase.plank + 15));
      if (last.pain) sec = Math.max(15, best - 10);
    }
    if (ctx.ready === 'baja') sec = Math.max(15, sec - 5);
    return {w: null, sec, action: last ? 'mantener' : 'nuevo', reason: last ? `Última vez: ${Math.max(...last.sets.map(x=>x.r||0))} s` : 'Primera vez: busca una postura perfecta.'};
  }
  if (ex.e === 'peso' || ex.e === 'barra') {
    if (!logs.length) return {w: null, action: 'nuevo', reason: 'Primera vez: técnica limpia y deja 3–4 repeticiones en reserva.'};
    const l = logs[0], best = Math.max(0, ...l.sets.filter(x => x.done).map(x => x.r || 0));
    if (l.pain) return {w: null, action: 'bajar', reason: 'Hubo dolor la última vez: haz menos repeticiones y para si reaparece.'};
    const hard = HARDER[id] && EXM[HARDER[id]];
    if (best >= (l.target?.hi ?? phase.hi) && (l.rpe || 10) <= 7) return {w: null, action: 'subir', reason: hard ? `Lo dominas: prueba ${hard.n} o suma 2 repeticiones.` : 'Lo dominas: suma 2 repeticiones por serie.'};
    return {w: null, action: 'mantener', reason: `Última vez: ${best} repeticiones. Busca ${Math.min(best + 1, l.target?.hi ?? phase.hi)}.`};
  }
  if (!logs.length) return {w: null, action: 'nuevo', reason: `Primera vez: elige un peso con el que podrías hacer ${phase.lo + 4}–${phase.hi + 3} repeticiones limpias. Deja 4–5 en reserva.`};
  const last = logs[0], prev = logs[1];
  const done = last.sets.filter(x => x.done && x.w != null);
  const anyW = logs.map(l => l.sets.filter(x => x.done && x.w != null).pop()).find(Boolean);
  let w = done.length ? done[done.length-1].w : last.pain && anyW ? anyW.w : null;
  if (w == null && last.pain) return {w: null, action: 'bajar', reason: 'Hubo dolor la última vez: usa un peso muy ligero y para si reaparece.'};
  if (w == null) return {w: null, action: 'nuevo', reason: 'Sin peso registrado: elige uno cómodo.'};
  const days = (now - last.date) / DAY;
  const lo = last.target?.lo ?? phase.lo, hi = last.target?.hi ?? phase.hi;
  const hitTop = s => s.sets.filter(x => x.done).length >= (s.target?.sets ?? 2) && s.sets.filter(x=>x.done).every(x => (x.r || 0) >= (s.target?.hi ?? hi));
  const below = done.filter(x => (x.r || 0) < lo).length;
  let action = 'mantener', reason = '';
  if (last.pain) { w = round(w * 0.8, st); action = 'bajar'; reason = 'Hubo dolor la última vez: -20 % y técnica impecable. Si vuelve, para y sustitúyelo.'; }
  else if (days > 28) { w = round(w * 0.8, st); action = 'reentrada'; reason = `Llevas ${Math.round(days)} días sin hacerlo: vuelve con un 20 % menos.`; }
  else if (days > 14) { w = round(w * 0.9, st); action = 'reentrada'; reason = `Llevas ${Math.round(days)} días sin hacerlo: vuelve con un 10 % menos.`; }
  else if ((last.rpe || 0) >= 9 || below >= Math.ceil(done.length / 2)) { w = round(w * 0.92, st); action = 'bajar'; reason = 'La última vez fue demasiado exigente: baja un poco y aléjate del fallo.'; }
  else {
    const easy = (last.rpe || 10) <= 7;
    const twoGood = hitTop(last) && easy && (!prev || hitTop(prev) || phase.n >= 3 || (last.rpe || 10) <= 6);
    const recentUp = logs.some(l => l.action === 'subir' && now - l.date < 6*DAY);
    const canUp = !recentUp && twoGood && ctx.fatigue !== 'alta' && ctx.regular && ctx.ready !== 'baja' && !(phase.n === 1 && (last.rpe || 10) > 6);
    if (canUp) { w = w + Math.max(st, round(w * 0.05, st)); action = 'subir'; reason = 'Completaste todas las series en el máximo de repeticiones con margen: sube un poco.'; }
    else if (hitTop(last) && easy && recentUp) reason = 'Ya subiste esta semana: consolida este peso antes del siguiente salto.';
    else if (hitTop(last) && easy) reason = ctx.fatigue === 'alta' ? 'Rendiste bien, pero hay fatiga acumulada: mantén el peso.' : !ctx.regular ? 'Rendiste bien; mantén el peso hasta entrenar con más regularidad.' : 'Rendiste bien; confirma una sesión más antes de subir.';
    else reason = `Mantén el peso y busca ${Math.min(hi, Math.max(...done.map(x=>x.r||0)) + 1)} repeticiones por serie.`;
  }
  if (ctx.ready === 'baja' && action !== 'bajar') { w = round(w * 0.9, st); reason += ' Hoy tu energía es baja: -10 %.'; }
  return {w: Math.max(0, w), action, reason};
}

/* ---------- Session builder ---------- */
const HARDER = {pushup_incline:'pushup_knee', pushup_knee:'pushup', box_squat:'air_squat', air_squat:'reverse_lunge', knee_plank:'plank', wall_sit:'air_squat', glute_bridge:'good_morning'};
const HOME_CORE = ['box_squat','pushup_incline','door_row','glute_bridge','superman','plank'];
const HOME_PRIORITY = {box_squat:7, pushup_incline:6, door_row:6, glute_bridge:5, superman:4, plank:3};
const HOME_ACC = ['dead_bug','bird_dog','calf_bw','side_plank','good_morning'];
const CORE = ['chest_press','lat_pulldown','leg_press','seated_row','shoulder_press','leg_curl','plank'];
const PRIORITY = {leg_press:7, chest_press:6, lat_pulldown:6, seated_row:5, leg_curl:4, shoulder_press:4, plank:3};
const ACCESSORY = ['face_pull','glute_bridge','dead_bug','lateral_raise','goblet_squat','bird_dog'];

function usable(id, prof, zones, avoid = []) {
  const ex = EXM[id]; if (!ex || avoid.includes(id)) return false;
  if (prof.equipment && prof.equipment[ex.e] === false) return false;
  return !ex.z.some(z => zones.includes(z));
}
function substitute(id, prof, zones, taken = [], avoid = []) {
  if (usable(id, prof, zones, avoid) && !taken.includes(id)) return id;
  const ex = EXM[id];
  for (const a of ex.alt) if (usable(a, prof, zones, avoid) && !taken.includes(a)) return a;
  const same = EX.find(e => e.g === ex.g && e.k === ex.k && !taken.includes(e.id) && usable(e.id, prof, zones, avoid));
  return same ? same.id : null;
}
function exSeconds(sets, rest, kind, sec) { const work = kind === 'time' ? (sec || 30) : 45; return sets * work + (sets - 1) * rest + 75; }

/* ---------- Cueva (home: adjustable dumbbells + chin-up bar) ----------
   5 short sessions/week rotating Torso → Pierna → Metabólico. Supersets (A1/A2) for density,
   finisher at the end for fat loss. Same phases, load logic and pain handling as the gym. */
const CUEVA_EQ = {maquina:false, polea:false, mancuerna:true, barra:true, peso:true, cardio:true};
const CUEVA_DAYS = {
  torso:      {name:'Torso', pairs:[['chinup','db_floor_press'], ['db_bent_row','db_shoulder_press'], ['db_curl','overhead_triceps']], acc:['lateral_raise','hang_knee_raise','plank']},
  pierna:     {name:'Pierna y core', pairs:[['goblet_squat','hang_knee_raise'], ['rdl_db','db_reverse_lunge'], ['db_bridge','side_plank']], acc:['calf_bw','dead_bug','farmer_walk']},
  metabolico: {name:'Metabólico', pairs:[['db_thruster','chinup'], ['db_swing','pushup'], ['db_reverse_lunge','db_bent_row']], acc:['mountain','plank'], meta:true}
};
const CUEVA_ORDER = ['torso','pierna','metabolico'];
function cuevaNext(sessions) {
  const last = [...sessions].filter(s => CUEVA_DAYS[s.day]).sort((a, b) => b.date - a.date)[0];
  return last ? CUEVA_ORDER[(CUEVA_ORDER.indexOf(last.day) + 1) % CUEVA_ORDER.length] : CUEVA_ORDER[0];
}
function cuevaSplit(min) {
  const warm = Math.max(3, Math.round(min * 0.13)), fin = Math.max(4, Math.round(min * 0.2)), cool = Math.max(2, Math.round(min * 0.07));
  return {warm, strength: min - warm - fin - cool, cardio: fin, cool};
}
const finRpe = n => n <= 1 ? '6–7' : n === 2 ? '7' : '7–8';

function buildCueva(prof, sessions, check, now) {
  const minutes = check.minutes || prof.duration || 30;
  prof = {...prof, equipment: CUEVA_EQ};
  const dayId = CUEVA_DAYS[check.day] ? check.day : cuevaNext(sessions), day = CUEVA_DAYS[dayId];
  const week = pweek(prof, sessions, now), phase = phaseFor(week);
  const fat = fatigue(sessions, now, prof.weeklyTarget);
  const rd = readiness(check, fat);
  const zones = [...new Set([...(prof.limits || []), ...(check.pain ? check.zones || [] : [])])];
  const severe = check.pain && check.painLevel >= 7;
  const t = cuevaSplit(minutes);
  const msgs = [];
  const regular = sessions.filter(s => now - s.date < 14*DAY).length >= 2;
  const lastAny = fat.last ? (now - fat.last.date) / DAY : null;
  if (lastAny !== null && lastAny > 14) msgs.push(`Han pasado ${Math.round(lastAny)} días desde tu último entrenamiento: sesión de reentrada con cargas reducidas.`);
  if (severe) msgs.push('Dolor intenso: hoy no hay fuerza. Solo movilidad y cardio suave. Si el dolor persiste, consulta con un profesional sanitario.');
  else if (check.pain) msgs.push(`Se evitan los ejercicios que cargan: ${zones.map(z => ZONES[z]).join(', ')}. Si algo duele, detén el ejercicio.`);
  if (rd.level === 'baja') msgs.push('Preparación baja: menos series, pesos -10 % y sin finisher intenso.');
  if (fat.level === 'alta') msgs.push('Fatiga acumulada alta: no se subirán cargas hoy.');
  const close = fat.hoursSince < 12;
  if (close) msgs.push('Entrenaste hace menos de 12 h: sesión más ligera.');

  let sets = phase.sets, rest = phase.rest, lo = phase.lo, hi = phase.hi;
  if (day.meta) { rest = Math.max(30, rest - 30); lo = Math.max(10, lo); hi = Math.max(15, hi); }
  if (phase.n === 2 && rd.level === 'alta' && minutes >= 30) sets = 3;
  if (rd.level === 'baja' || close) { sets = Math.max(1, sets - 1); rest += 15; }
  const TRANS = 15;

  const lastDone = id => { const l = exLogs(sessions, id)[0]; return l ? (now - l.date) / DAY : 999; };
  const avoid = EX.filter(e => { const l = exLogs(sessions, e.id)[0]; return l && l.pain && now - l.date < 14*DAY; }).map(e => e.id);
  if (avoid.length && !severe) msgs.push(`Se sustituye${avoid.length > 1 ? 'n' : ''} por dolor reciente: ${avoid.map(a => EXM[a].n).join(', ')}.`);
  const work = (id, sec) => EXM[id].k === 'time' ? (sec || phase.plank) : 40;
  const groups = [];
  let strengthSec = severe ? 0 : t.strength * 60, used = 0;
  if (!severe) {
    const taken = [];
    for (const pair of day.pairs) {
      const g = [];
      for (const id0 of pair) {
        const id = id0 === 'pushup' && lastDone('pushup') === 999 && phase.n <= 1 ? 'pushup_knee' : id0;
        const sid = substitute(id, prof, zones, taken, avoid);
        if (sid) { g.push({id: sid, from: sid !== id0 ? id0 : null}); taken.push(sid); }
      }
      if (g.length) groups.push(g);
    }
    const cost = (g, n) => n * (g.reduce((a, x) => a + work(x.id), 0) + TRANS * (g.length - 1)) + (n - 1) * rest + 90;
    const fit = n => { let u = 0; const keep = []; for (const g of groups) { const c = cost(g, n); if (u + c <= strengthSec + 60) { keep.push(g); u += c; } } return {keep, u}; };
    let r = fit(sets);
    if (r.keep.length < Math.min(2, groups.length) && sets > 1) { sets -= 1; r = fit(sets); }
    else if (r.keep.length === groups.length && sets < 4 && rd.level !== 'baja' && !close) { const r2 = fit(sets + 1); if (r2.keep.length === groups.length) { sets += 1; r = r2; } }
    groups.splice(0, groups.length, ...r.keep); used = r.u;
    const spare = strengthSec - used;
    if (spare > 200 && rd.level !== 'baja') {
      const n = sessions.length;
      for (let i = 0; i < day.acc.length; i++) {
        const id = day.acc[(n + i) % day.acc.length];
        if (groups.some(g => g.some(x => x.id === id)) || !usable(id, prof, zones, avoid)) continue;
        const c = 2 * work(id) + rest + 75;
        if (c <= spare) { groups.push([{id, from: null, acc: true}]); used += c; break; }
      }
    }
  }
  let finMin = severe ? minutes - t.warm - t.cool : t.cardio;
  const leftover = Math.max(0, strengthSec - used);
  if (!severe && leftover >= 150) finMin = Math.min(Math.max(finMin, 10), finMin + Math.floor(leftover / 60));

  const ctx = {now, fatigue: fat.level, regular, ready: rd.level === 'baja' || close ? 'baja' : rd.level};
  const exercises = [];
  groups.forEach((g, gi) => g.forEach((x, xi) => {
    const ex = EXM[x.id], rec = recommend(x.id, sessions, phase, ctx), tm = ex.k === 'time';
    const ss = x.acc ? 2 : sets, last = xi === g.length - 1;
    const rr = ex.rr && ex.rr[phase.n - 1];
    exercises.push({id: x.id, from: x.from, acc: !!x.acc, sets: ss, lo: tm ? rec.sec : rr ? rr[0] : lo, hi: tm ? rec.sec : rr ? rr[1] : hi, kind: ex.k,
      rest: g.length > 1 && !last ? TRANS : rest, w: rec.w, action: rec.action, reason: rec.reason,
      sg: g.length > 1 ? gi : null, tag: g.length > 1 ? String.fromCharCode(65 + gi) + (xi + 1) : null});
  }));

  const soft = rd.level === 'baja' || severe || fat.level === 'alta' || zones.includes('lumbar');
  const machine = soft ? (zones.includes('rodilla') ? 'walk_out' : 'high_knees') : 'finisher';
  const mode = soft ? 'continuo suave' : day.meta ? 'AMRAP' : 'EMOM';
  const rpe = soft ? '3–4' : finRpe(phase.n);
  const cardio = {machine, min: finMin, mode, rpe, day: dayId, options: CARDIO_HOME, guide: cardioGuide(machine, mode, rpe, finMin, dayId)};
  return {created: now, place: 'casa', day: dayId, dayName: day.name, minutes, week, phase: phase.n, phaseName: phase.name, readiness: rd, fatigue: fat.level, zones, severe,
    split: {...t, cardio: finMin}, rir: phase.rir, msgs, warm: warmup(t.warm, zones, true, dayId), exercises, cardio, cool: cooldown(t.cool, true)};
}

function build(prof, sessions, check, now) {
  if (check.place === 'casa') return buildCueva(prof, sessions, check, now);
  const minutes = check.minutes || prof.duration || 45;
  const home = false;
  if (home) prof = {...prof, equipment: {maquina:false, polea:false, mancuerna:false, peso:true, cardio:true}};
  const week = pweek(prof, sessions, now), phase = phaseFor(week);
  const fat = fatigue(sessions, now, prof.weeklyTarget);
  const rd = readiness(check, fat);
  const zones = [...new Set([...(prof.limits || []), ...(check.pain ? check.zones || [] : [])])];
  const severe = check.pain && check.painLevel >= 7;
  const t = split(minutes);
  const msgs = [];
  const last14 = sessions.filter(s => now - s.date < 14*DAY).length;
  const regular = last14 >= 2;
  const lastAny = fat.last ? (now - fat.last.date) / DAY : null;
  if (lastAny !== null && lastAny > 14) msgs.push(`Han pasado ${Math.round(lastAny)} días desde tu último entrenamiento: sesión de reentrada con cargas reducidas.`);
  if (severe) msgs.push('Dolor intenso: hoy no hay fuerza. Solo movilidad y cardio suave. Si el dolor persiste, consulta con un profesional sanitario.');
  else if (check.pain) msgs.push(`Se evitan los ejercicios que cargan: ${zones.map(z => ZONES[z]).join(', ')}. Si algo duele, detén el ejercicio.`);
  if (rd.level === 'baja') msgs.push('Preparación baja: menos series, pesos -10 % y descansos más largos.');
  if (fat.level === 'alta') msgs.push('Fatiga acumulada alta: no se subirán cargas hoy.');
  if (fat.hoursSince < 20) msgs.push('Entrenaste hace menos de 20 h: sesión más ligera para respetar la recuperación.');

  let sets = phase.sets, rest = phase.rest, lo = phase.lo, hi = phase.hi;
  if (phase.n === 2 && rd.level === 'alta' && minutes >= 45) sets = 3;
  if (rd.level === 'baja' || fat.hoursSince < 20) { sets = Math.max(1, sets - 1); rest += 15; }
  if (minutes <= 30) rest = Math.max(45, rest - 15);

  let strengthSec = severe ? 0 : t.strength * 60;
  let cardioMin = t.cardio;
  // choose exercises: core routine, swapped for pain/equipment, ordered by recency then priority
  const lastDone = id => { const l = exLogs(sessions, id)[0]; return l ? (now - l.date) / DAY : 999; };
  // exercises that hurt in the last 14 days are swapped out
  const avoid = EX.filter(e => { const l = exLogs(sessions, e.id)[0]; return l && l.pain && now - l.date < 14*DAY; }).map(e => e.id);
  if (avoid.length && !severe) msgs.push(`Se sustituye${avoid.length > 1 ? 'n' : ''} por dolor reciente: ${avoid.map(a => EXM[a].n).join(', ')}.`);
  let picks = [];
  if (!severe) {
    for (const id0 of home ? HOME_CORE : CORE) {
      // calisthenics: harder variants as the phase advances
      const id = home && phase.n >= 3 && id0 === 'box_squat' ? 'air_squat' : home && phase.n >= 4 && id0 === 'pushup_incline' ? 'pushup_knee' : id0;
      const sid = substitute(id, prof, zones, picks.map(p => p.id), avoid);
      if (sid && !picks.some(p => p.id === sid)) picks.push({id: sid, from: sid !== id ? id : null, pr: (home ? HOME_PRIORITY[id0] : PRIORITY[id]) + Math.min(3, lastDone(sid) / 3)});
    }
    const ranked = [...picks].sort((a,b) => b.pr - a.pr);
    let used = 0; const keep = new Set();
    const cost = p => exSeconds(sets, rest, EXM[p.id].k, phase.plank);
    for (const p of ranked) { const c = cost(p); if (used + c <= strengthSec + 60) { keep.add(p.id); used += c; } }
    if (keep.size < Math.min(3, ranked.length) && sets > 1) { // too short: drop a set
      sets -= 1; used = 0; keep.clear();
      for (const p of ranked) { const c = cost(p); if (used + c <= strengthSec + 60) { keep.add(p.id); used += c; } }
    }
    picks = picks.filter(p => keep.has(p.id));
    // spare time → accessory (rotating), only if readiness not low
    const spare = strengthSec - used;
    if (spare > 240 && rd.level !== 'baja') {
      const n = sessions.length;
      const ACC = home ? HOME_ACC : ACCESSORY;
      for (let i = 0; i < ACC.length; i++) {
        const id = ACC[(n + i) % ACC.length];
        if (picks.some(p => p.id === id) || !usable(id, prof, zones, avoid)) continue;
        if (exSeconds(2, rest, EXM[id].k, phase.plank) <= spare) { picks.push({id, from: null, acc: true}); break; }
      }
    }
    const leftover = Math.max(0, strengthSec - used);
    if (leftover >= 180 && !picks.some(p=>p.acc)) cardioMin += Math.floor(leftover / 120);
  } else cardioMin = minutes - t.warm - t.cool;

  const ctx = {now, fatigue: fat.level, regular, ready: rd.level === 'baja' || fat.hoursSince < 20 ? 'baja' : rd.level};
  const exercises = picks.map(p => {
    const ex = EXM[p.id];
    const ss = p.acc ? 2 : sets;
    const rec = recommend(p.id, sessions, phase, ctx);
    return {id: p.id, from: p.from, acc: !!p.acc, sets: ss, lo: ex.k === 'time' ? rec.sec : lo, hi: ex.k === 'time' ? rec.sec : hi, kind: ex.k, rest, w: rec.w, action: rec.action, reason: rec.reason};
  });

  // cardio machine
  const order = home ? CARDIO_HOME : [prof.cardioPref || 'treadmill', ...CARDIO];
  const avoidC = {rower: zones.includes('lumbar') || zones.includes('hombro'), treadmill: zones.includes('rodilla') && check.painLevel >= 4};
  const machine = order.find(m => (prof.equipment?.cardio !== false) && !avoidC[m]) || 'bike';
  const easy = rd.level === 'baja' || severe || fat.level === 'alta';
  const mode = easy ? 'continuo suave' : phase.cardioMode;
  const rpe = easy ? '3–4' : phase.cardioRpe;
  const cardio = {machine, min: cardioMin, mode, rpe, options: home ? CARDIO_HOME : CARDIO, guide: cardioGuide(machine, mode, rpe, cardioMin)};

  const warm = warmup(t.warm, zones, home);
  const cool = cooldown(t.cool);
  return {created: now, place: home ? 'casa' : 'gym', minutes, week, phase: phase.n, phaseName: phase.name, readiness: rd, fatigue: fat.level, zones, severe, split: {...t, cardio: cardioMin}, rir: phase.rir, msgs, warm, exercises, cardio, cool};
}

function cardioGuide(m, mode, rpe, min, day) {
  if (m === 'finisher') {
    const f = {
      torso: `EMOM ${min} min: minutos impares, 12 swings con mancuerna; pares, 10 escaladores por pierna. Lo que sobre del minuto es descanso.`,
      pierna: `EMOM ${min} min: minutos impares, 8 thrusters ligeros; pares, 30 s de rodillas altas rápidas.`,
      metabolico: `AMRAP ${min} min: 8 swings + 6 flexiones + 10 sentadillas goblet, sin parar. Apunta las rondas y bátelas la próxima vez.`
    }[day] || `EMOM ${min} min: minutos impares, 12 swings; pares, 10 escaladores por pierna.`;
    return `${f} Esfuerzo ${rpe}/10. Usa un peso más ligero que en la fuerza.`;
  }
  const tips = {
    treadmill: 'Camina a 5–6 km/h con inclinación 2–6 %. Sube primero la inclinación, no la velocidad.',
    bike: 'Cadencia 75–90 rpm, resistencia media-baja.',
    elliptical: 'Ritmo constante, resistencia que te permita hablar.',
    rower: '20–24 paladas/min, técnica antes que potencia.',
    high_knees: 'Marcha en el sitio subiendo rodillas, sin saltos. Bajo impacto.',
    walk_out: 'Sal a caminar rápido; si hay cuestas, mejor.'
  };
  let plan = `${min} min continuos a esfuerzo ${rpe}/10 (puedes hablar con frases).`;
  if (mode.startsWith('intervalos')) {
    const blocks = Math.max(2, Math.floor((min - 4) / 3));
    plan = `2 min suaves + ${blocks} × (1 min algo más rápido / 2 min suave) + resto suave. Esfuerzo ${rpe}/10 en los tramos rápidos.`;
  }
  return `${plan} ${tips[m]}`;
}
function warmup(min, zones, home, day) {
  const sec = min * 60, cardio = Math.max(90, sec - 150);
  const mob = day ? [
    {t:'Círculos de hombros y brazos', s:25, skip: zones.includes('hombro')},
    {t:'Colgado activo de la barra (2 × 10 s)', s:30, skip: day === 'pierna' || zones.includes('hombro')},
    {t:'Gato-camello (8)', s:25},
    {t:'Bisagra de cadera sin peso (10)', s:25, skip: zones.includes('lumbar')},
    {t:day === 'torso' ? 'Flexiones lentas (5)' : 'Sentadilla goblet ligera (8)', s:30, skip: zones.includes(day === 'torso' ? 'hombro' : 'rodilla')},
    {t:'Rotaciones de tronco', s:20}
  ].filter(x => !x.skip) : [
    {t:'Círculos de hombros y brazos', s:30, skip: zones.includes('hombro')},
    {t:'Rotaciones de tronco', s:30},
    {t:'Bisagra de cadera sin peso (10)', s:30, skip: zones.includes('lumbar')},
    {t:'Sentadilla al aire lenta (10)', s:30, skip: zones.includes('rodilla')},
    {t:'Gato-camello (8)', s:30}
  ].filter(x => !x.skip);
  const items = [{t: home ? 'Marcha y rodillas altas suaves' : 'Cardio suave (bici o cinta)', s:cardio}];
  let left = sec - cardio;
  for (const m of mob) { if (left < 20) break; items.push({t:m.t, s:Math.min(m.s, left)}); left -= m.s; }
  return items;
}
function cooldown(min, home) {
  const sec = min * 60, walk = Math.max(home ? 40 : 60, Math.round(sec * 0.4));
  const st = ['Estiramiento de cuádriceps', 'Estiramiento de isquiotibiales', 'Estiramiento de pecho en pared', 'Estiramiento de dorsal', 'Respiración profunda'];
  const items = [{t: home ? 'Caminar por casa y bajar pulsaciones' : 'Caminar suave y bajar pulsaciones', s:walk}];
  let left = sec - walk;
  for (const t of st) { if (left < 20) break; const s = Math.min(40, left); items.push({t, s}); left -= s; }
  return items;
}

/* ---------- Next recommendation ---------- */
function nextUp(prof, sessions, now) {
  const fat = fatigue(sessions, now, prof.weeklyTarget), week = pweek(prof, sessions, now), phase = phaseFor(week);
  const cueva = (prof.main || 'casa') === 'casa';
  const today = (new Date(now).getDay() + 6) % 7;
  const pref = (prof.days || []).includes(today);
  const thisWeek = sessions.filter(s => s.date >= weekStart(now)).length;
  const target = prof.weeklyTarget || Math.max(2, (prof.days || []).length || 3);
  const dur = prof.duration || 45;
  if (cueva) {
    const d = cuevaNext(sessions), D = CUEVA_DAYS[d];
    if (fat.hoursSince < 12) return {kind:'descanso', title:'Recupera hoy', text:'Entrenaste hace menos de 12 horas. Descansa o camina 20–30 min suave.', minutes:dur, phase, week, day:d};
    if (fat.level === 'alta') return {kind:'suave', title:'Sesión suave en casa', text:'Llevas bastante carga esta semana. Mejor una sesión corta o caminar.', minutes:Math.min(20, dur), phase, week, day:d};
    const gap = fat.last ? Math.floor((now - fat.last.date) / DAY) : null;
    let text = `En casa · ${D.name} · ${phase.name} (semana ${Math.min(week, 8)}${week > 8 ? '+' : ''}). Superseries de ${phase.sets} series y finisher.`;
    if (gap !== null && gap > 14) text = `Vuelta tras ${gap} días: sesión de reentrada con cargas reducidas. ` + text;
    if (thisWeek >= target) text += ' Ya cumpliste tu objetivo semanal: todo lo que sume es extra.';
    return {kind:'fullbody', title:`En casa · ${D.name}`, text, minutes:dur, phase, week, day:d};
  }
  if (fat.hoursSince < 20) return {kind:'descanso', title:'Recupera hoy', text:'Entrenaste hace menos de 20 horas. Descansa o camina 20–30 min suave. Si vas al gimnasio, la app preparará una sesión ligera.', minutes:dur, phase, week};
  if (fat.level === 'alta') return {kind:'suave', title:'Sesión suave recomendada', text:'Llevas bastante carga esta semana. Mejor una sesión corta o cardio suave.', minutes:Math.min(30, dur), phase, week};
  const gap = fat.last ? Math.floor((now - fat.last.date) / DAY) : null;
  let text = `Full Body · ${phase.name} (semana ${Math.min(week, 8)}${week > 8 ? '+' : ''}). ${phase.sets} series de ${phase.lo}–${phase.hi} repeticiones.`;
  if (gap !== null && gap > 14) text = `Vuelta tras ${gap} días: sesión de reentrada con cargas reducidas. ` + text;
  if (thisWeek >= target) text += ' Ya cumpliste tu objetivo semanal: todo lo que sume es extra.';
  else if (pref) text += ' Hoy es uno de tus días preferentes.';
  return {kind:'fullbody', title:'Full Body', text, minutes:dur, phase, week};
}

/* ---------- Strength index ----------
   For each main lift: best estimated 1RM so far vs the first one recorded.
   Index = 100 × average of (best / first) across lifts with data → 100 at start, 118 = +18 %. */
const LIFTS = ['chest_press','lat_pulldown','leg_press','seated_row','shoulder_press','leg_curl',
  'goblet_squat','db_floor_press','db_bent_row','rdl_db','db_shoulder_press'];
function strength(sessions) {
  const first = {}, best = {}, pts = [];
  for (const s of [...sessions].sort((a,b) => a.date - b.date)) {
    let changed = false;
    for (const e of s.exercises || []) {
      if (!LIFTS.includes(e.id) || e.pain) continue;
      for (const x of e.sets) {
        if (!x.done || !x.w || !x.r) continue;
        const v = x.w * (1 + Math.min(x.r, 15) / 30);
        if (first[e.id] == null) first[e.id] = v;
        if (v > (best[e.id] || 0)) { best[e.id] = v; changed = true; }
      }
    }
    const ids = Object.keys(first);
    if (ids.length && changed) pts.push({t: s.date, idx: 100 * ids.reduce((a, id) => a + best[id] / first[id], 0) / ids.length});
  }
  const lifts = Object.keys(first).map(id => ({id, first: first[id], best: best[id], pct: (best[id] / first[id] - 1) * 100})).sort((a, b) => b.pct - a.pct);
  const cur = pts.length ? pts[pts.length - 1].idx : 100;
  return {pts, lifts, idx: cur, gain: cur - 100};
}

/* ---------- Stats ---------- */
function e1rm(w, r) { return w * (1 + r / 30); }
function records(sessions) {
  const pr = {};
  for (const s of [...sessions].sort((a,b) => a.date - b.date)) for (const e of s.exercises || []) for (const x of e.sets) {
    if (!x.done) continue;
    const p = pr[e.id] || (pr[e.id] = {w:0, r:0, e1:0, date:0, kind: EXM[e.id]?.k});
    if (EXM[e.id]?.k === 'time') { if ((x.r||0) > p.r) { p.r = x.r; p.date = s.date; } continue; }
    if (x.w == null) continue;
    if (x.w > p.w || (x.w === p.w && x.r > p.r)) { p.w = x.w; p.r = x.r; p.date = s.date; }
    p.e1 = Math.max(p.e1, e1rm(x.w, x.r));
  }
  return pr;
}
function newRecords(before, session) {
  const prev = records(before), out = [];
  const after = records([...before, session]);
  for (const id in after) {
    const a = after[id], b = prev[id];
    if (!(session.exercises || []).some(e => e.id === id)) continue;
    if (!b) continue; // first time isn't a record
    if (a.kind === 'time' ? a.r > b.r : a.w > b.w || (a.w === b.w && a.r > b.r)) out.push({id, ...a});
  }
  return out;
}
function volume(s) { return (s.exercises || []).reduce((t, e) => t + e.sets.reduce((u, x) => u + (x.done && x.w ? x.w * (x.r || 0) : 0), 0), 0); }

return {EX, EXM, CARDIO, CARDIO_HOME, CUEVA_DAYS, CUEVA_ORDER, cuevaNext, cardioGuide, HARDER, EQ_LABEL, DIFF, ZONES, PHASES, demoSVG, dayKey, weekStart, monthKey, DAY,
  programWeek, pweek, phaseFor, fatigue, readiness, split, recommend, build, nextUp, records, newRecords, volume, strength, LIFTS, lastWeight, exLogs, substitute, usable, stepFor};
})();
if (typeof module !== 'undefined') module.exports = GP;
/* ===================== /ENGINE ===================== */
