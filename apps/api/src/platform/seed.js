export function seed() {
  const people = [
    ["u1","Aarav Mehta","Frontend Developer","Bengaluru, India",["React","JavaScript","Tailwind CSS"],"Building thoughtful web experiences and looking for creative collaborators."],
    ["u2","Priya Sharma","UI/UX Designer","Mumbai, India",["Figma","UX Research","Prototyping"],"I turn complex ideas into simple, human centered products."],
    ["u3","Rohan Kapoor","Backend Developer","Pune, India",["Node.js","PostgreSQL","Express"],"Backend developer interested in tools for student communities."],
    ["u4","Ananya Rao","ML Engineer","Delhi, India",["Python","Machine Learning","Data Science"],"Exploring applied machine learning through collaborative projects."],
    ["u5","Kabir Singh","Full Stack Developer","Hyderabad, India",["React","Node.js","Python"],"I enjoy shipping full stack prototypes at hackathons."],
    ["u6","Meera Joshi","Product Designer","Remote",["Figma","Design Systems","Illustration"],"Product designer seeking meaningful early stage projects."]
  ].map(([id,name,role,location,skills,bio],i)=>({id,name,role,location,skills,bio,roles:[role],avatar:i,links:[],portfolio:[]}));
  const projects = [
    ["p1","Campus Connect","A community hub for students to discover campus events, clubs, and people who share their interests.","Web App","u2",["React","Node.js","Figma"],["Frontend Developer","Backend Developer"],0,"Hackathon"],
    ["p2","EcoTrack Dashboard","A sustainability dashboard that turns everyday carbon data into actionable insights.","Web App","u3",["React","Python","Data Science"],["Frontend Developer","Data Scientist"],1,"Startup"],
    ["p3","PixelForge Studio","A collaborative creative workspace for designers to build and share interactive moodboards.","Design","u6",["Figma","React","Prototyping"],["Frontend Developer","UI/UX Designer"],2,"Side Project"],
    ["p4","StudySphere","A shared study space with resources and collaborative learning sessions.","Education","u4",["Python","React"],["Full Stack Developer"],3,"College Project"],
    ["p5","Open Campus Map","An interactive map of useful campus spaces, accessibility details, and study spots.","Web App","u5",["React","PostgreSQL"],["UI/UX Designer"],4,"Side Project"],
    ["p6","Community Pulse","A tool to help campus clubs understand participation and plan better events.","Data & AI","u2",["Python","Data Science","Figma"],["ML Engineer"],5,"Competition"]
  ].map(([id,title,description,category,ownerId,skills,roles,art,type],i)=>({
    id,title,description,category,ownerId,skills,art,type,status:"open",createdAt:new Date(Date.now()-(i+1)*86400000).toISOString(),
    positions:roles.map((role,j)=>({id:`${id}-r${j}`,role,capacity:1}))
  }));
  return {people,projects,applications:[],memberships:projects.map(p=>({id:`${p.id}-owner`,projectId:p.id,userId:p.ownerId,role:"Project owner"})),conversations:[],messages:[],notifications:[]};
}
