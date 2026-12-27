// Short, manually verified excerpts reserved for a second encounter.
const rows=`
2007|If you were to examine the birth certificates of every soccer player|examine|考察|体检|考试|birth certificates|如果你去_各位足球运动员的出生证明。|材料是用来研究的，接受检查的并非运动员本人。
2012|offers a host of examples of the social cure in action|a host of|大量|一位主持人|一小部分|examples|提供了_社会疗法实际应用的例子。|整个词组修饰复数名词，说明数量。
2012|Chomsky’s grammar should show patterns of language change|patterns|规律|花纹|样板|language change|乔姆斯基的语法应该能展示语言变化的_。|看语言随时间如何有序变化。
2013|Should advertisers assume that people are happy to be tracked and sent behavioural ads?|assume|以为|承担|就任|happy|广告商是否应该_人们乐于被追踪并接收行为广告？|质疑的是广告商对用户意愿的预设。
2016|town and country planning has enabled it to retain an enviable rural coherence|retain|保留|记住|聘请|rural coherence|城乡规划使之得以_令人羡慕的乡村整体风貌。|规划让原有特色继续存在。
2017|concrete benefits, such as approval of a contract or regulation|concrete|具体的|混凝土的|坚硬的|approval|_利益，例如合同或法规获批。|后面给出了可以明确指认的利益。
2024|mining operators and other commercial interests often at odds with environmental rules|at odds with|相冲突|打赌|相符合|environmental rules|采矿经营者和其他商业利益方常常与环保规定_。|产业诉求和环保约束之间存在矛盾。
2025|Scientists have employed a variety of ways to engage the general public|employed|运用|雇用|发明|ways|科学家_多种方式吸引公众参与。|动词的宾语是方法，公众是这些方法要吸引的对象。
2025|what’s the appeal of a long, sweaty day|appeal|吸引力|上诉|呼吁|sweaty|那么，漫长而汗流浃背的一天有何_？|提问的是如此辛苦为什么还让人感兴趣。
2026|the human’s side of history through written accounts|accounts|记述|账户|解释|history|通过书面_了解人类视角的历史。|书面材料记录了过去的经历。
2026|has suspended a training program and issued a statement|issued|发布|发行证券|流出|statement|暂停培训项目并_声明。|声明是向外界公开的文件。
2026|But inventions shape all of us|shape|塑造|形状|测量|inventions|但发明_着我们每一个人。|发明改变人们的生活和行为。
`.trim().split('\n')
export default rows.map(row=>{
 const [date,text,target,good,common,other,cue,zh,why]=row.split('|')
 const year=Number(date)
 const id='link-'+date+'-'+target.replaceAll(' ','-')
 return {id,year,exam:'k',kind:'read',text,target,good,common,other,cue,zh,why,difficulty:2,sourceLabel:date+' 年考研英语'+(year>=2010?'一':'')+' · 节选',url:'https://bu.cnies.org/posts/graduate-entrance/english/real/en1/'+date+'-en1/'}
})
