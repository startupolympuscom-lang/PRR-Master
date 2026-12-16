import type { CompanySettings } from "./types";

/** Conditions générales de location — bilingual FR / AR, parameterised by the company settings. */
export function contractTerms(s: CompanySettings, deposit: number) {
  const dep = deposit.toLocaleString("fr-FR").replace(/\u202f/g, " ");
  return [
    {
      fr: ["Locataire et conducteurs", "Le véhicule ne peut être conduit que par le locataire et les conducteurs déclarés au contrat, âgés de 21 ans au moins et titulaires depuis un an au moins d'un permis de conduire valide de la catégorie requise. Ils présentent leur CIN ou passeport, dont une copie est conservée par l'agence."],
      ar: ["المكتري والسائقون", "لا يحق سياقة السيارة إلا للمكتري وللسائقين المصرح بهم في العقد، البالغين 21 سنة على الأقل والحاصلين منذ سنة على الأقل على رخصة سياقة صالحة من الصنف المطلوب. ويدلون ببطاقة التعريف الوطنية أو جواز السفر، وتحتفظ الوكالة بنسخة منها."],
    },
    {
      fr: ["Durée et prolongation", "La location est conclue pour la durée indiquée au recto, calculée par tranches de 24 heures à partir de l'heure de remise ; toute journée commencée est due. Une prolongation doit être demandée à l'agence avant la fin du contrat et réglée d'avance ; à défaut, le locataire est en situation de non-restitution."],
      ar: ["مدة الكراء والتمديد", "يبرم الكراء للمدة المبينة في الوجه، وتحتسب بفترات 24 ساعة ابتداء من ساعة التسليم، وكل يوم بدأ يؤدى كاملا. ويجب طلب التمديد من الوكالة قبل انتهاء العقد وأداء ثمنه مسبقا، وإلا اعتبر المكتري في وضعية عدم إرجاع السيارة."],
    },
    {
      fr: ["État du véhicule", "Le véhicule est remis en bon état de marche et de propreté, avec ses documents et accessoires, après un état des lieux contradictoire (photos 360° et relevé des dommages). Tout dommage non signalé au départ et constaté au retour est réputé survenu pendant la location et reste à la charge du locataire."],
      ar: ["حالة السيارة", "تسلم السيارة في حالة جيدة ونظيفة مع وثائقها ولوازمها، بعد معاينة حضورية (صور 360 درجة وجرد الأضرار). وكل ضرر لم يذكر عند التسليم وعوين عند الإرجاع يعتبر واقعا خلال مدة الكراء ويبقى على عاتق المكتري."],
    },
    {
      fr: ["Utilisation du véhicule", "Le locataire utilise le véhicule en bon père de famille et respecte le code de la route (loi n° 52-05). Il est interdit de sous-louer ou prêter le véhicule, de transporter des personnes ou marchandises contre rémunération, de dépasser le nombre de places, de participer à des courses, de tracter, de rouler hors route ou sous l'effet de l'alcool ou de stupéfiants."],
      ar: ["استعمال السيارة", "يستعمل المكتري السيارة استعمال الشخص الحريص ويحترم مدونة السير (القانون رقم 52.05). ويمنع كراؤها من الباطن أو إعارتها، أو نقل الأشخاص أو البضائع بمقابل، أو تجاوز عدد المقاعد، أو المشاركة في السباقات، أو الجر، أو السياقة خارج الطرق أو تحت تأثير الكحول أو المخدرات."],
    },
    {
      fr: ["Territoire", "Le véhicule ne peut circuler qu'à l'intérieur du territoire marocain. Toute sortie du territoire est interdite sans autorisation écrite de l'agence ; à défaut, les frais de douane, de rapatriement et tous les dommages restent à la charge du locataire."],
      ar: ["المجال الترابي", "لا يجوز استعمال السيارة إلا داخل التراب الوطني المغربي، ويمنع إخراجها منه دون إذن كتابي من الوكالة، وإلا تحمل المكتري مصاريف الجمارك والإرجاع وجميع الأضرار."],
    },
    {
      fr: ["Carburant", `Le carburant est à la charge du locataire. Le véhicule est restitué avec le même niveau qu'au départ ; le carburant manquant est facturé ${s.fuel_level_price} MAD par palier manquant. Une erreur de carburant et ses réparations restent à la charge du locataire.`],
      ar: ["الوقود", `الوقود على عاتق المكتري، وترجع السيارة بنفس المستوى عند التسليم، ويفوتر الوقود الناقص بـ ${s.fuel_level_price} درهم عن كل مرحلة ناقصة. ويتحمل المكتري الخطأ في نوع الوقود وإصلاحاته.`],
    },
    {
      fr: ["Kilométrage", `Le kilométrage inclus est de ${s.km_per_day} km par jour de location. Chaque kilomètre supplémentaire est facturé ${s.extra_km_price} MAD. Le kilométrage est relevé au compteur au départ et au retour ; toute intervention sur le compteur entraîne la facturation de 500 km par jour.`],
      ar: ["المسافة المقطوعة", `المسافة المسموح بها هي ${s.km_per_day} كلم عن كل يوم كراء، ويفوتر كل كيلومتر إضافي بـ ${s.extra_km_price} درهم. ويسجل العداد عند التسليم وعند الإرجاع، وكل تلاعب بالعداد يترتب عنه احتساب 500 كلم عن كل يوم.`],
    },
    {
      fr: ["Entretien et mécanique", "Le locataire surveille les niveaux d'huile et d'eau et s'arrête dès qu'un voyant s'allume. L'usure normale est à la charge de l'agence. Les réparations dues à une négligence ou à une mauvaise utilisation sont à la charge du locataire. Aucune réparation ne peut être faite sans l'accord de l'agence."],
      ar: ["الصيانة والميكانيك", "يراقب المكتري مستوى الزيت والماء ويتوقف عند اشتعال أي مؤشر تحذير. ويبقى التآكل العادي على عاتق الوكالة، أما الإصلاحات الناتجة عن الإهمال أو سوء الاستعمال فعلى عاتق المكتري. ولا يجوز القيام بأي إصلاح دون موافقة الوكالة."],
    },
    {
      fr: ["Pneumatiques", "Le locataire reconnaît recevoir les cinq pneus (roue de secours comprise) en bon état. En cas de crevaison, de coupure ou de détérioration autre que l'usure normale, il les remplace immédiatement à ses frais par des pneus de même dimension et de même marque."],
      ar: ["العجلات", "يقر المكتري بتسلم العجلات الخمس (بما فيها عجلة الاحتياط) في حالة جيدة. وفي حالة ثقب أو قطع أو تلف غير التآكل العادي، يستبدلها فورا على نفقته بعجلات من نفس المقاس والعلامة."],
    },
    {
      fr: ["Assurance et franchise", "Le véhicule est assuré en responsabilité civile. Les dommages au véhicule restent à la charge du locataire dans la limite de la franchise, sauf option souscrite. L'assurance ne couvre ni les dommages causés en état d'ivresse, par un conducteur non déclaré, hors route ou en violation du contrat, ni les objets laissés dans le véhicule."],
      ar: ["التأمين والخلوص", "السيارة مؤمنة في إطار المسؤولية المدنية. وتبقى الأضرار اللاحقة بالسيارة على عاتق المكتري في حدود مبلغ الخلوص، ما لم يشترك في خيار التخفيض. ولا يغطي التأمين الأضرار الناتجة عن السكر أو عن سائق غير مصرح به أو خارج الطرق أو بخرق العقد، ولا الأغراض المتروكة داخل السيارة."],
    },
    {
      fr: ["Accident", "En cas d'accident, le locataire prévient l'agence immédiatement et au plus tard dans les 24 heures, remplit un constat amiable ou fait constater l'accident par la police ou la gendarmerie, et ne reconnaît aucune responsabilité sans l'accord de l'agence. Les jours d'immobilisation du véhicule dus à sa faute lui sont facturés au tarif journalier."],
      ar: ["حادثة السير", "في حالة حادثة، يخبر المكتري الوكالة فورا وفي أجل أقصاه 24 ساعة، ويحرر محضرا وديا أو يطلب معاينة الحادثة من طرف الشرطة أو الدرك، ولا يعترف بأي مسؤولية دون موافقة الوكالة. وتفوتر عليه أيام توقف السيارة الناتجة عن خطئه بالثمن اليومي."],
    },
    {
      fr: ["Vol et perte", "En cas de vol, le locataire dépose plainte dans les 24 heures et remet à l'agence le récépissé, les clés et les documents du véhicule. À défaut, il est redevable de la valeur du véhicule. La perte des clés ou des documents est facturée, ainsi que les frais de duplicata."],
      ar: ["السرقة والضياع", "في حالة السرقة، يضع المكتري شكاية داخل 24 ساعة ويسلم للوكالة وصلها ومفاتيح السيارة ووثائقها، وإلا أصبح ملزما بقيمة السيارة. ويفوتر ضياع المفاتيح أو الوثائق ومصاريف استخراج نظائرها."],
    },
    {
      fr: ["Restitution et retard", `Le véhicule est restitué au lieu, à la date et à l'heure prévus, aux heures d'ouverture de l'agence, avec ses clés, documents et accessoires. Tout retard est facturé ${s.late_hour_price} MAD par heure ; au-delà de 24 heures sans nouvelles, l'agence peut signaler le véhicule aux autorités.`],
      ar: ["الإرجاع والتأخير", `ترجع السيارة في المكان والتاريخ والساعة المحددة، خلال أوقات عمل الوكالة، مع مفاتيحها ووثائقها ولوازمها. ويفوتر كل تأخير بـ ${s.late_hour_price} درهم عن كل ساعة، وبعد 24 ساعة دون خبر يحق للوكالة إشعار السلطات.`],
    },
    {
      fr: ["Caution et paiement", `Le prix de la location est payé d'avance ou à la livraison selon le mode choisi. Une caution de ${dep} MAD est versée au départ ; elle est restituée après l'état des lieux de retour, déduction faite des sommes dues (dommages, carburant, kilomètres, retard, amendes, nettoyage). Un chèque de garantie peut être encaissé pour ces sommes.`],
      ar: ["الضمانة والأداء", `يؤدى ثمن الكراء مسبقا أو عند التسليم حسب طريقة الأداء المختارة. وتدفع ضمانة قدرها ${dep} درهم عند التسليم، وترجع بعد معاينة الإرجاع مع خصم المبالغ المستحقة (الأضرار، الوقود، الكيلومترات، التأخير، المخالفات، التنظيف). ويجوز صرف شيك الضمان لتغطية هذه المبالغ.`],
    },
    {
      fr: ["Amendes et contraventions", "Le locataire est seul responsable des contraventions, amendes, frais de fourrière et poursuites douanières pendant la location, y compris celles constatées par radar. Il rembourse à l'agence toute somme réglée à sa place, et l'agence peut communiquer son identité aux autorités."],
      ar: ["المخالفات والغرامات", "يتحمل المكتري وحده المخالفات والغرامات ومصاريف المحجز والمتابعات الجمركية خلال مدة الكراء، بما فيها المسجلة بالرادار. ويرد للوكالة كل مبلغ أدته عنه، ويحق للوكالة تبليغ هويته للسلطات المختصة."],
    },
    {
      fr: ["Résiliation", "En cas de non-respect du contrat, de déclaration inexacte ou de chèque sans provision, l'agence peut mettre fin à la location et reprendre le véhicule où qu'il se trouve, aux frais du locataire, sans préjudice des sommes dues."],
      ar: ["فسخ العقد", "في حالة خرق العقد أو تصريح غير صحيح أو شيك بدون رصيد، يحق للوكالة إنهاء الكراء واسترجاع السيارة أينما وجدت على نفقة المكتري، دون الإخلال بالمبالغ المستحقة."],
    },
    {
      fr: ["Données personnelles", "Les données du locataire sont traitées pour l'exécution du contrat, la gestion des sinistres et des amendes, conformément à la loi n° 09-08. Le véhicule peut être équipé d'un traceur GPS utilisé pour sa sécurité."],
      ar: ["المعطيات الشخصية", "تعالج معطيات المكتري لتنفيذ العقد وتدبير الحوادث والمخالفات، طبقا للقانون رقم 09.08. ويمكن أن تكون السيارة مجهزة بجهاز تتبع GPS يستعمل لحمايتها."],
    },
    {
      fr: ["Signature électronique et litiges", "Le locataire accepte que sa signature électronique apposée en ligne ait la même valeur que sa signature manuscrite (loi n° 43-20). Le présent contrat est soumis au droit marocain. En cas de litige, les parties cherchent d'abord une solution amiable ; à défaut, le tribunal du siège de l'agence est seul compétent."],
      ar: ["التوقيع الإلكتروني والنزاعات", "يقبل المكتري أن يكون لتوقيعه الإلكتروني نفس قيمة توقيعه الخطي (القانون رقم 43.20). ويخضع هذا العقد للقانون المغربي. وفي حالة نزاع، يسعى الطرفان أولا إلى حل ودي، وإلا كانت المحكمة التي يوجد بدائرتها مقر الوكالة وحدها المختصة."],
    },
  ];
}
