export const categories=['jobs','results','admit-card','answer-key','admission','scholarship','important','syllabus','yojana','documents','10th-iti'];
export const contentSchema={type:'object',additionalProperties:false,required:['titleEn','summary','sourceUrl','officialUrl'],properties:{
  formatVersion:{type:'integer',const:2},
  seoTitle:{type:'string',maxLength:120},seoDescription:{type:'string',maxLength:300},
  // Deep validation is shared with the editor and runs at the content-service boundary.
  jobDetails:{type:'object',additionalProperties:true},richSections:{type:'object',additionalProperties:true},
  dateStatus:{type:'object',additionalProperties:false,properties:Object.fromEntries(['start','last','exam','result'].map(key=>[key,{const:'tba'}]))},
  ...Object.fromEntries(['examBody','state','qualification','fee','ageLimit','eligibilityEn','eligibilityHi','howToEn','howToHi','beneficiaries','benefit','requiredDocuments'].map(key=>[key,{type:'string',maxLength:10000}])),
  vacancies:{type:'integer',minimum:0},
  editorFields:{type:'object',maxProperties:200,additionalProperties:{type:'string',maxLength:30000}},
  extraLinks:{type:'array',maxItems:30,items:{type:'object',additionalProperties:false,required:['title','url'],properties:{title:{type:'string',minLength:1,maxLength:120},url:{type:'string',maxLength:2048,format:'uri',pattern:'^https://'}}}},
  dates:{type:'object',additionalProperties:false,properties:Object.fromEntries(['start','last','exam','result'].map(key=>[key,{type:'string',format:'date'}]))},
  bodyMarkdown:{type:'string',minLength:1,maxLength:30000},
  titleEn:{type:'string',minLength:3,maxLength:300}, titleHi:{type:'string',maxLength:300},summary:{type:'string',minLength:1,maxLength:10000},
  sourceUrl:{type:'string',maxLength:2048,format:'uri',pattern:'^https://'},officialUrl:{type:'string',maxLength:2048,format:'uri',pattern:'^https://'},
}};

export const draftSchema = {type:'object',additionalProperties:false,required:['category','slug','content'],properties:{category:{type:'string',enum:categories},slug:{type:'string',maxLength:180,pattern:'^[a-z0-9]+(-[a-z0-9]+)*$'},content:contentSchema}};
