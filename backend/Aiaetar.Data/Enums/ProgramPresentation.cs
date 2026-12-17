namespace Aiaetar.Data.Enums;

// How a program is delivered. The website's card shows it as an on-site/online chip, and the prototype's own
// vocabulary has three values, so the catalogue keeps all three.
public enum ProgramDelivery
{
    Onsite,
    Online,
    Blended,
}

// How deep the program goes, as the card and the program page describe it. Null means the site says nothing.
public enum ProgramLevel
{
    Basic,
    Intermediate,
    Advanced,
}

// The website's five buckets, which are not the catalogue's four categories: a Course can be a short course or an
// engineering one, and the site also separates leadership and e-learning. So the bucket is stored per program, and
// only falls back to the catalogue category when nobody set it - see ProgramSiteCategories.For.
public enum ProgramSiteCategory
{
    Diploma,
    Short,
    Elearning,
    Leadership,
    Engineering,
}
