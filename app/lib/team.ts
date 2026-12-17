// The people behind ROInt, shown on /about. Funders and partners look here first, so keep it real:
// a name, a photo, and profiles people can check. Role, bio, and skills are in the messages
// (about.founderRole, about.founderBio, about.founderSkills) so they can be translated.

export type TeamMember = {
  name: string;
  /** Path under /public, e.g. "/team/founder.jpg" (square, at least 400 px). Null shows initials. */
  photo: string | null;
  location: string;
  /** ORCID iD as a full URL: the permanent researcher identifier academics look for. */
  orcid?: string;
  links: { website?: string; github?: string; linkedin?: string; x?: string };
};

export const FOUNDER: TeamMember = {
  name: "Janak Singh Raikhola",
  photo: "/team/janak.jpg",
  location: "Kathmandu, Nepal",
  orcid: "https://orcid.org/0009-0000-7974-8107",
  links: {
    website: "https://jraikhola.com.np/",
    github: "https://github.com/lushiv",
    linkedin: "https://www.linkedin.com/in/janakprofile",
  },
};
