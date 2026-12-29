export const typeLabel = (value: string, lang: "zh" | "en" = "zh") => {
  const zh: Record<string, string> = {
    lecture: "课程",
    concept: "概念",
    entity: "实体",
    person: "人物",
    organization: "机构",
    tool: "工具",
    technique: "技术",
    disease: "疾病",
    anatomy: "解剖结构",
    molecule: "分子",
    journal: "期刊",
    course: "课程",
  };
  const en: Record<string, string> = {
    lecture: "Lecture",
    concept: "Concept",
    entity: "Entity",
    person: "Person",
    organization: "Organization",
    tool: "Tool",
    technique: "Technique",
    disease: "Disease",
    anatomy: "Anatomy",
    molecule: "Molecule",
    journal: "Journal",
    course: "Course",
  };
  const table = lang === "en" ? en : zh;
  return table[value] ?? value;
};

export const relationLabel = (value: string, lang: "zh" | "en" = "zh") => {
  const zh: Record<string, string> = {
    covers: "讲解",
    mentions: "提及",
    related: "相关",
    appears_in: "出现于",
    part_of: "属于",
    uses: "应用",
    based_on: "基于",
    treats: "治疗",
    studies: "研究",
    developed_by: "开发于",
    founded_by: "创立者",
    works_at: "任职",
    located_at: "位于",
  };
  const en: Record<string, string> = {
    covers: "covers",
    mentions: "mentions",
    related: "related",
    appears_in: "appears in",
    part_of: "part of",
    uses: "uses",
    based_on: "based on",
    treats: "treats",
    studies: "studies",
    developed_by: "developed by",
    founded_by: "founded by",
    works_at: "works at",
    located_at: "located at",
  };
  const table = lang === "en" ? en : zh;
  return table[value] ?? value;
};
