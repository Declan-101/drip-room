export const styles = ['Casual','Streetwear','Formal','Athletic','Other'];
export function filterClothes(items,{category='All',style='All',query=''}) {
 const search=query.trim().toLowerCase();
 return items.filter(item=>(category==='All'||item.category===category)&&(style==='All'||(item.style||'Casual')===style)&&(!search||[item.name,item.category,item.style||'Casual'].some(value=>value.toLowerCase().includes(search))));
}
